package com.pm.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.pm.model.HelpRequest;
import com.pm.model.Project;
import com.pm.model.SolutionKnowledge;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.model.User;
import com.pm.notification.NotificationService;
import com.pm.repo.HelpRequestRepository;
import com.pm.repo.SolutionKnowledgeRepository;
import com.pm.repo.UserRepository;

@Service
public class SmartHelpService {

    private static final double SIMILARITY_THRESHOLD = 0.12;
    private static final int MAX_SIMILAR_SOLUTIONS = 5;

    private final HelpRequestRepository helpRequests;
    private final SolutionKnowledgeRepository solutions;
    private final UserRepository users;
    private final AccessService access;
    private final AIHelpService aiHelp;
    private final MongoTemplate mongoTemplate;
    private final NotificationService notifications;

    public SmartHelpService(
            HelpRequestRepository helpRequests,
            SolutionKnowledgeRepository solutions,
            UserRepository users,
            AccessService access,
            AIHelpService aiHelp,
            MongoTemplate mongoTemplate,
            NotificationService notifications
    ) {
        this.helpRequests = helpRequests;
        this.solutions = solutions;
        this.users = users;
        this.access = access;
        this.aiHelp = aiHelp;
        this.mongoTemplate = mongoTemplate;
        this.notifications = notifications;
    }

    // ------------------------------------------------
    // RESPONSE DTOs
    // ------------------------------------------------

    public record SimilarSolution(
            String id,
            String problem,
            String solution,
            String solvedByName,
            double similarity
    ) {}

    public record RecommendedTeammate(
            String userId,
            String name,
            long similarProblemsSolved,
            long activeTasks
    ) {}

    public record SearchResponse(
            List<SimilarSolution> similarSolutions,
            RecommendedTeammate recommendedTeammate,
            String aiSuggestion
    ) {}

    // ------------------------------------------------
    // CREATE HELP REQUEST
    // POST /api/help/stuck
    // ------------------------------------------------

    public HelpRequest createHelpRequest(
            String taskId,
            String problem,
            User me
    ) {
        if (taskId == null || taskId.isBlank()) {
            throw ApiException.badRequest("Task ID is required");
        }

        if (problem == null || problem.isBlank()) {
            throw ApiException.badRequest("Problem description is required");
        }

        if (problem.length() > 5000) {
            throw ApiException.badRequest("Problem description is too long");
        }

        Task task = access.task(taskId);

        Project project = access.joinedProject(task.projectId, me);

        HelpRequest request = new HelpRequest();

        request.workspaceId = project.workspaceId;
        request.projectId = project.id;
        request.taskId = task.id;
        request.taskTitle = task.title;
        request.createdBy = me.id;
        request.createdByName = me.name;
        request.problem = problem.trim();
        request.status = "OPEN";
        request.createdAt = Instant.now();
        request.updatedAt = Instant.now();

        HelpRequest saved = helpRequests.save(request);

        notifyAssigner(task, project, me, saved.problem);

        return saved;
    }

    // Tell whoever assigned the task (or the team lead) that someone is stuck
    private void notifyAssigner(Task task, Project project, User me, String problem) {
        String recipientId = task.assignedById;

        // Old tasks and self-assigned tasks go to the team lead
        if (recipientId == null || recipientId.isBlank()
                || recipientId.equals(me.id)) {
            recipientId = project.teamLead;
        }

        if (recipientId == null || recipientId.isBlank()
                || recipientId.equals(me.id)) {
            return;
        }

        String shortProblem = problem.length() > 150
                ? problem.substring(0, 150) + "..."
                : problem;

        try {
            notifications.send(
                    recipientId,
                    "TASK_STUCK",
                    me.name + " is stuck",
                    "Task \"" + task.title + "\": " + shortProblem,
                    "/taskDetails?projectId=" + task.projectId + "&taskId=" + task.id
            );
        } catch (Exception e) {
            // a failed notification must not fail the help request
            org.slf4j.LoggerFactory.getLogger(SmartHelpService.class)
                    .error("Stuck notification failed", e);
        }
    }

    // ------------------------------------------------
    // SEARCH SIMILAR SOLUTIONS + AI
    // POST /api/help/search
    // ------------------------------------------------

    public SearchResponse searchSolutions(
            String helpRequestId,
            String taskId,
            String problem,
            User me
    ) {
        if (helpRequestId == null || helpRequestId.isBlank()
                || taskId == null || taskId.isBlank()) {
            throw ApiException.badRequest("Help request ID and task ID are required");
        }

        if (problem == null || problem.isBlank()) {
            throw ApiException.badRequest("Problem description is required");
        }

        Task task = access.task(taskId);

        Project project = access.joinedProject(task.projectId, me);

        HelpRequest request = helpRequests
                .findByIdAndWorkspaceId(helpRequestId, project.workspaceId)
                .orElseThrow(() -> ApiException.notFound("Help request"));

        if (!Objects.equals(request.createdBy, me.id)) {
            throw ApiException.forbidden("You cannot access this help request");
        }

        if (!Objects.equals(request.taskId, task.id)
                || !Objects.equals(request.projectId, project.id)) {
            throw ApiException.badRequest("Help request does not match this task");
        }

        if ("RESOLVED".equals(request.status)) {
            throw ApiException.badRequest("This help request is already resolved");
        }

        // Use the original saved problem as the source of truth.
        String currentProblem = request.problem;

        if (currentProblem == null || currentProblem.isBlank()) {
            throw ApiException.badRequest("Help request has no problem description");
        }

        // Load previous solutions from the same workspace.
        List<SolutionKnowledge> knowledge =
                solutions.findByWorkspaceIdOrderByCreatedAtDesc(
                        project.workspaceId
                );

        // Find the most similar previously solved problems.
        List<SimilarSolution> similarSolutions = knowledge.stream()
                .filter(Objects::nonNull)
                .filter(item -> item.problem != null && item.solution != null)
                .map(item -> new SimilarSolution(
                        item.id,
                        item.problem,
                        item.solution,
                        item.solvedByName,
                        calculateSimilarity(currentProblem, item.problem)
                ))
                .filter(item -> item.similarity() >= SIMILARITY_THRESHOLD)
                .sorted(
                        Comparator.comparingDouble(
                                SimilarSolution::similarity
                        ).reversed()
                )
                .limit(MAX_SIMILAR_SOLUTIONS)
                .toList();

        // Recommend a teammate based on similar solved problems.
        RecommendedTeammate teammate =
                recommendTeammate(project, me, currentProblem, knowledge);

        // Give relevant previous solutions to Gemini.
        List<String> previousSolutions = similarSolutions.stream()
                .map(item -> "Problem: " + item.problem()
                        + "\nSolution: " + item.solution())
                .toList();

        String suggestion = aiHelp.generateSuggestion(
                task.title,
                task.description,
                currentProblem,
                previousSolutions
        );

        return new SearchResponse(
                similarSolutions,
                teammate,
                suggestion
        );
    }

    // ------------------------------------------------
    // REQUEST TEAMMATE SUPPORT
    // POST /api/help/{id}/request-support
    // ------------------------------------------------

    public HelpRequest requestSupport(
            String helpRequestId,
            String userId,
            User me
    ) {
        if (helpRequestId == null || helpRequestId.isBlank()) {
            throw ApiException.badRequest("Help request ID is required");
        }

        if (userId == null || userId.isBlank()) {
            throw ApiException.badRequest("Teammate ID is required");
        }

        HelpRequest request = helpRequests.findById(helpRequestId)
                .orElseThrow(() -> ApiException.notFound("Help request"));

        Project project = access.joinedProject(request.projectId, me);

        if (!Objects.equals(request.createdBy, me.id)) {
            throw ApiException.forbidden("You cannot modify this help request");
        }

        if ("RESOLVED".equals(request.status)) {
            throw ApiException.badRequest(
                    "This help request is already resolved"
            );
        }

        if (userId.equals(me.id)) {
            throw ApiException.badRequest(
                    "You cannot request support from yourself"
            );
        }

        Set<String> memberIds = project.memberIds == null
                ? new HashSet<>()
                : new HashSet<>(project.memberIds);

        boolean isProjectMember = memberIds.contains(userId);
        boolean isProjectLead = userId.equals(project.teamLead);

        if (!isProjectMember && !isProjectLead) {
            throw ApiException.badRequest(
                    "The selected teammate is not a member of this project"
            );
        }

        User teammate = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Teammate"));

        request.supportRequestedBy = me.id;
        request.supportUserId = teammate.id;
        request.supportRequestedAt = Instant.now();
        request.updatedAt = Instant.now();

        return helpRequests.save(request);
    }

    // ------------------------------------------------
    // RESOLVE AND SAVE SOLUTION
    // POST /api/help/{id}/resolve
    // ------------------------------------------------

    public HelpRequest resolveRequest(
            String helpRequestId,
            String solution,
            User me
    ) {
        if (helpRequestId == null || helpRequestId.isBlank()) {
            throw ApiException.badRequest("Help request ID is required");
        }

        if (solution == null || solution.isBlank()) {
            throw ApiException.badRequest("Solution is required");
        }

        if (solution.length() > 10000) {
            throw ApiException.badRequest("Solution is too long");
        }

        HelpRequest request = helpRequests.findById(helpRequestId)
                .orElseThrow(() -> ApiException.notFound("Help request"));

        Project project = access.joinedProject(request.projectId, me);

        if (!Objects.equals(request.createdBy, me.id)) {
            throw ApiException.forbidden("You cannot resolve this help request");
        }

        if ("RESOLVED".equals(request.status)) {
            throw ApiException.badRequest("This request is already resolved");
        }

        Task task = access.task(request.taskId);

        if (!Objects.equals(task.projectId, project.id)) {
            throw ApiException.notFound("Task");
        }

        // Update the original help request.
        request.solution = solution.trim();
        request.status = "RESOLVED";
        request.updatedAt = Instant.now();

        HelpRequest savedRequest = helpRequests.save(request);

        // Store the solution for future team members.
        SolutionKnowledge knowledge = new SolutionKnowledge();

        knowledge.workspaceId = project.workspaceId;
        knowledge.projectId = project.id;
        knowledge.taskId = task.id;
        knowledge.taskTitle = task.title;
        knowledge.problem = request.problem;
        knowledge.normalizedProblem = normalize(request.problem);
        knowledge.solution = solution.trim();
        knowledge.solvedByUserId = me.id;
        knowledge.solvedByName = me.name;
        knowledge.createdAt = Instant.now();

        solutions.save(knowledge);

        return savedRequest;
    }

    // ------------------------------------------------
    // TEAMMATE RECOMMENDATION
    // ------------------------------------------------

    private RecommendedTeammate recommendTeammate(
            Project project,
            User me,
            String currentProblem,
            List<SolutionKnowledge> knowledge
    ) {
        Set<String> candidateIds = project.memberIds == null
                ? new HashSet<>()
                : new HashSet<>(project.memberIds);

        if (project.teamLead != null && !project.teamLead.isBlank()) {
            candidateIds.add(project.teamLead);
        }

        candidateIds.remove(me.id);

        if (candidateIds.isEmpty()) {
            return null;
        }

        List<User> candidates = users.findAllById(candidateIds);

        List<RecommendedTeammate> recommendations = new ArrayList<>();

        for (User candidate : candidates) {

            if (candidate == null || candidate.id == null) {
                continue;
            }

            // Count only similar problems solved by this teammate.
            long similarSolvedCount = knowledge.stream()
                    .filter(Objects::nonNull)
                    .filter(item -> Objects.equals(
                            item.solvedByUserId,
                            candidate.id
                    ))
                    .filter(item -> item.problem != null)
                    .filter(item -> calculateSimilarity(
                            currentProblem,
                            item.problem
                    ) >= SIMILARITY_THRESHOLD)
                    .count();

            // Count tasks assigned to this teammate that are not completed.
            Query query = new Query(
                    Criteria.where("assigneeId").is(candidate.id)
                            .and("status").ne(TaskStatus.DONE)
            );

            long activeTasks = mongoTemplate.count(query, Task.class);

            recommendations.add(
                    new RecommendedTeammate(
                            candidate.id,
                            candidate.name,
                            similarSolvedCount,
                            activeTasks
                    )
            );
        }

        // Prioritize:
        // 1. More similar problems solved.
        // 2. Fewer active tasks.
        return recommendations.stream()
                .sorted(
                        Comparator
                                .comparingLong(
                                        RecommendedTeammate::similarProblemsSolved
                                )
                                .reversed()
                                .thenComparingLong(
                                        RecommendedTeammate::activeTasks
                                )
                )
                .findFirst()
                .orElse(null);
    }

    // ------------------------------------------------
    // TEXT SIMILARITY
    // ------------------------------------------------

    private double calculateSimilarity(
            String first,
            String second
    ) {
        Set<String> firstWords = words(first);
        Set<String> secondWords = words(second);

        if (firstWords.isEmpty() || secondWords.isEmpty()) {
            return 0;
        }

        Set<String> intersection = new HashSet<>(firstWords);
        intersection.retainAll(secondWords);

        Set<String> union = new HashSet<>(firstWords);
        union.addAll(secondWords);

        return (double) intersection.size() / union.size();
    }

    private Set<String> words(String text) {
        Set<String> result = new HashSet<>();

        if (text == null || text.isBlank()) {
            return result;
        }

        for (String word : text.toLowerCase(Locale.ROOT)
                .split("[^a-z0-9]+")) {

            if (word.length() > 2) {
                result.add(word);
            }
        }

        return result;
    }

    private String normalize(String text) {
        if (text == null) {
            return "";
        }

        return Pattern.compile("[^a-z0-9 ]")
                .matcher(text.toLowerCase(Locale.ROOT))
                .replaceAll(" ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}