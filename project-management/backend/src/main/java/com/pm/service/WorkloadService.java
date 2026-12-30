
package com.pm.service;

import com.pm.model.Priority;
import com.pm.model.Project;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.ProjectRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class WorkloadService {

    private static final int CAPACITY_POINTS = 10;

    private final AccessService access;
    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final UserRepository users;
    private final TaskService taskService;

    public WorkloadService(
            AccessService access,
            ProjectRepository projects,
            TaskRepository tasks,
            UserRepository users,
            TaskService taskService
    ) {
        this.access = access;
        this.projects = projects;
        this.tasks = tasks;
        this.users = users;
        this.taskService = taskService;
    }

    public record MemberWorkload(
            String userId,
            String name,
            String email,
            String image,
            int totalTasks,
            int todoTasks,
            int inProgressTasks,
            int completedTasks,
            int workloadPoints,
            int capacityPoints,
            int workloadPercentage,
            String workloadStatus
    ) {}

    public record Recommendation(
            String userId,
            String name,
            String image,
            int activeTasks,
            int workloadPoints,
            int workloadPercentage,
            String reason
    ) {}

    public record WorkloadDashboard(
            int totalMembers,
            int totalTasks,
            int activeTasks,
            int completedTasks,
            List<MemberWorkload> members
    ) {}

    public record AssignmentResult(
            String message,
            String taskId,
            String assigneeId
    ) {}

    private int points(Priority priority) {
        if (priority == null) return 2;

        return switch (priority) {
            case LOW -> 1;
            case MEDIUM -> 2;
            case HIGH -> 3;
        };
    }

    private boolean active(Task task) {
        return task.status != TaskStatus.DONE;
    }

    private int workloadPercentage(int points) {
        return Math.round((points * 100f) / CAPACITY_POINTS);
    }

    private String workloadStatus(int percentage) {
        if (percentage >= 100) return "OVERLOADED";
        if (percentage >= 80) return "HIGH";
        if (percentage >= 50) return "MODERATE";
        return "AVAILABLE";
    }

    private Map<String, List<Task>> groupTasksByAssignee(
            Collection<Task> taskList
    ) {
        Map<String, List<Task>> result = new HashMap<>();

        for (Task task : taskList) {
            if (task.assigneeId != null && !task.assigneeId.isBlank()) {
                result.computeIfAbsent(
                        task.assigneeId,
                        ignored -> new ArrayList<>()
                ).add(task);
            }
        }

        return result;
    }

    public WorkloadDashboard getWorkspaceWorkload(
            String workspaceId,
            User me
    ) {
        Workspace workspace = access.workspace(workspaceId, me);

        List<Project> workspaceProjects =
                projects.findByWorkspaceId(workspace.id);

        List<String> projectIds = workspaceProjects.stream()
                .map(project -> project.id)
                .toList();

        List<Task> workspaceTasks = projectIds.isEmpty()
                ? List.of()
                : tasks.findByProjectIdIn(projectIds);

        Set<String> memberIds = new LinkedHashSet<>();

        workspace.members.forEach(member -> memberIds.add(member.userId));

        workspaceProjects.forEach(project -> {
            memberIds.addAll(project.memberIds);

            if (project.teamLead != null) {
                memberIds.add(project.teamLead);
            }
        });

        List<User> workspaceUsers = users.findAllById(memberIds);

        Map<String, List<Task>> grouped =
                groupTasksByAssignee(workspaceTasks);

        List<MemberWorkload> memberResults = new ArrayList<>();

        for (User user : workspaceUsers) {
            List<Task> assigned = grouped.getOrDefault(
                    user.id,
                    List.of()
            );

            int todo = 0;
            int inProgress = 0;
            int completed = 0;
            int workloadPoints = 0;

            for (Task task : assigned) {
                if (task.status == TaskStatus.DONE) {
                    completed++;
                } else {
                    workloadPoints += points(task.priority);

                    if (task.status == TaskStatus.TODO) {
                        todo++;
                    } else if (task.status == TaskStatus.IN_PROGRESS) {
                        inProgress++;
                    }
                }
            }

            int percentage = workloadPercentage(workloadPoints);

            memberResults.add(new MemberWorkload(
                    user.id,
                    user.name,
                    user.email,
                    user.image,
                    assigned.size(),
                    todo,
                    inProgress,
                    completed,
                    workloadPoints,
                    CAPACITY_POINTS,
                    percentage,
                    workloadStatus(percentage)
            ));
        }

        memberResults.sort(
                Comparator.comparingInt(MemberWorkload::workloadPoints)
                        .reversed()
        );

        int completedTasks = (int) workspaceTasks.stream()
                .filter(task -> task.status == TaskStatus.DONE)
                .count();

        return new WorkloadDashboard(
                memberResults.size(),
                workspaceTasks.size(),
                workspaceTasks.size() - completedTasks,
                completedTasks,
                memberResults
        );
    }

    public List<Recommendation> recommendMembers(
            String taskId,
            User me
    ) {
        Task targetTask = access.task(taskId);
        Project project = access.joinedProject(targetTask.projectId, me);

        Workspace workspace = access.workspace(project.workspaceId, me);

        List<Project> workspaceProjects =
                projects.findByWorkspaceId(workspace.id);

        List<String> projectIds = workspaceProjects.stream()
                .map(item -> item.id)
                .toList();

        List<Task> workspaceTasks = projectIds.isEmpty()
                ? List.of()
                : tasks.findByProjectIdIn(projectIds);

        Map<String, List<Task>> grouped =
                groupTasksByAssignee(workspaceTasks);

        List<User> candidates = users.findAllById(project.memberIds);

        List<Recommendation> recommendations = new ArrayList<>();

        for (User candidate : candidates) {
            List<Task> assigned = grouped.getOrDefault(
                    candidate.id,
                    List.of()
            );

            int activeTasks = 0;
            int workloadPoints = 0;

            for (Task task : assigned) {
                if (active(task)) {
                    activeTasks++;
                    workloadPoints += points(task.priority);
                }
            }

            int percentage = workloadPercentage(workloadPoints);

            String reason = percentage >= 100
                    ? "Already at or above the suggested capacity"
                    : percentage >= 80
                    ? "High workload; consider another member"
                    : percentage >= 50
                    ? "Moderate workload; may be suitable"
                    : "Available capacity for another task";

            recommendations.add(new Recommendation(
                    candidate.id,
                    candidate.name,
                    candidate.image,
                    activeTasks,
                    workloadPoints,
                    percentage,
                    reason
            ));
        }

        recommendations.sort(
                Comparator.comparingInt(Recommendation::workloadPoints)
        );

        return recommendations;
    }

    public AssignmentResult reassignTask(
            String taskId,
            String assigneeId,
            User me
    ) {
        Task task = access.task(taskId);

        // TaskService performs manager permission and project-member checks.
        TaskService.Changes changes = new TaskService.Changes(
                null,
                null,
                null,
                null,
                null,
                assigneeId == null ? "" : assigneeId,
                null
        );

        taskService.update(taskId, me, changes);

        return new AssignmentResult(
                "Task assignment updated successfully",
                taskId,
                assigneeId == null || assigneeId.isBlank()
                        ? null
                        : assigneeId
        );
    }
}
