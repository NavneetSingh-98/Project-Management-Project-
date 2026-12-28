

package com.pm.service;

import com.pm.model.Priority;
import com.pm.model.Project;
import com.pm.model.ProjectStatus;
import com.pm.model.Task;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.CommentRepository;
import com.pm.repo.MilestoneRepository;
import com.pm.repo.ProjectRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class ProjectService {

    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final CommentRepository comments;
    private final UserRepository users;
    private final AccessService access;
    private final MailService mail;
    private final MilestoneRepository milestones;

    public ProjectService(
            ProjectRepository projects,
            TaskRepository tasks,
            CommentRepository comments,
            UserRepository users,
            AccessService access,
            MailService mail,
            MilestoneRepository milestones
    ) {
        this.projects = projects;
        this.tasks = tasks;
        this.comments = comments;
        this.users = users;
        this.access = access;
        this.mail = mail;
        this.milestones = milestones;
    }

    public record Details(
            String name,
            String description,
            ProjectStatus status,
            Priority priority,
            LocalDate startDate,
            LocalDate endDate,
            int progress
    ) {}

    public String create(
            String workspaceId,
            User me,
            Details details,
            String leadEmail,
            List<String> memberEmails
    ) {
        Workspace workspace = access.adminWorkspace(workspaceId, me);

        Project project = new Project();
        project.workspaceId = workspaceId;

        apply(project, details);

        User lead = leadEmail == null || leadEmail.isBlank()
                ? me
                : workspaceUser(workspace, leadEmail);

        project.teamLead = lead.id;
        project.memberIds.add(lead.id);

        if (memberEmails != null) {
            memberEmails.forEach(email ->
                    project.memberIds.add(workspaceUser(workspace, email).id)
            );
        }

        projects.save(project);

        users.findAllById(project.memberIds).forEach(user -> {
            if (!user.id.equals(me.id)) {
                notifyAdded(user, project, me);
            }
        });

        return project.id;
    }

    public void update(String id, User me, Details details) {
        Project project = access.managedProject(id, me);

        apply(project, details);

        projects.save(project);
    }

    public void delete(String id, User me) {
        Project project = access.managedProject(id, me);

        // Delete all task comments and tasks.
        for (Task task : tasks.findByProjectId(project.id)) {
            comments.deleteByTaskId(task.id);
            tasks.delete(task);
        }

        // Delete all milestones belonging to this project.
        milestones.deleteByProjectId(project.id);

        // Finally, delete the project.
        projects.delete(project);
    }

    public void addMember(String id, User me, String email) {
        Project project = access.managedProject(id, me);

        User user = workspaceUser(
                access.workspace(project.workspaceId, me),
                email
        );

        if (project.memberIds.add(user.id)) {
            project.updatedAt = Instant.now();

            projects.save(project);

            notifyAdded(user, project, me);
        }
    }

    private void apply(Project project, Details d) {
        if (d.startDate() != null
                && d.endDate() != null
                && d.endDate().isBefore(d.startDate())) {
            throw ApiException.badRequest(
                    "End date cannot be before start date"
            );
        }

        project.name = d.name().trim();
        project.description = d.description();
        project.status = d.status() == null
                ? ProjectStatus.PLANNING
                : d.status();

        project.priority = d.priority() == null
                ? Priority.MEDIUM
                : d.priority();

        project.startDate = d.startDate();
        project.endDate = d.endDate();
        project.progress = d.progress();
        project.updatedAt = Instant.now();
    }

    private User workspaceUser(Workspace workspace, String email) {
        return users.findByEmail(AuthService.normalize(email))
                .filter(u -> AccessService.isMember(workspace, u.id))
                .orElseThrow(() ->
                        ApiException.badRequest(
                                email + " is not a member of this workspace"
                        )
                );
    }

    private void notifyAdded(User user, Project project, User by) {
        mail.send(
                user.email,
                "You were added to " + project.name,
                "Hi " + user.name + ",\n\n"
                        + by.name + " added you to the project \""
                        + project.name + "\"."
        );
    }
}
