package com.pm.service;

import com.pm.activity.ActivityLogService;
import com.pm.model.Comment;
import com.pm.model.Priority;
import com.pm.model.Project;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.model.TaskType;
import com.pm.model.User;
import com.pm.notification.MentionService;
import com.pm.notification.NotificationService;
import com.pm.repo.CommentRepository;
import com.pm.repo.MilestoneRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class TaskService {
    private final TaskRepository tasks;
    private final CommentRepository comments;
    private final UserRepository users;
    private final AccessService access;
    private final MailService mail;
    private final NotificationService notifications;
    private final MentionService mentionService;
    private final ActivityLogService activity;
    private final MilestoneRepository milestones;
    private final MilestoneProgressService milestoneProgress;

    public TaskService(TaskRepository tasks, CommentRepository comments, UserRepository users,
                       AccessService access, MailService mail,
                       NotificationService notifications, MentionService mentionService,
                       ActivityLogService activity, MilestoneRepository milestones,
                       MilestoneProgressService milestoneProgress) {
        this.tasks = tasks;
        this.comments = comments;
        this.users = users;
        this.access = access;
        this.mail = mail;
        this.notifications = notifications;
        this.mentionService = mentionService;
        this.activity = activity;
        this.milestones = milestones;
        this.milestoneProgress = milestoneProgress;
    }

    /** A null field means "leave unchanged". An empty assigneeId or milestoneId means "remove". */
    public record Changes(String title, String description, TaskStatus status, TaskType type,
                          Priority priority, String assigneeId, LocalDate dueDate, String milestoneId) {
        // keeps other code that creates tasks without a milestone working
        public Changes(String title, String description, TaskStatus status, TaskType type,
                       Priority priority, String assigneeId, LocalDate dueDate) {
            this(title, description, status, type, priority, assigneeId, dueDate, null);
        }
    }

    public String create(String projectId, User me, Changes changes) {
        Project project = access.managedProject(projectId, me);
        if (changes.title() == null || changes.title().isBlank() || changes.dueDate() == null) {
            throw ApiException.badRequest("Title and due date are required");
        }
        Task task = new Task();
        task.projectId = projectId;
        apply(task, project, changes);
        if (task.assigneeId != null) {
            task.assignedById = me.id;
        }
        tasks.save(task);
        milestoneProgress.sync(task.milestoneId);
        activity.record(projectId, "TASK_CREATED", me.name, "created task \"" + task.title + "\"");
        notifyAssignee(task, project, me);
        return task.id;
    }

    public void update(String id, User me, Changes changes) {
        Task task = access.task(id);
        Project project = access.project(task.projectId, me);
        // The assignee may change the status. Anything else needs the lead or an admin.
        boolean statusOnly = changes.title() == null && changes.description() == null && changes.type() == null
                && changes.priority() == null && changes.assigneeId() == null && changes.dueDate() == null
                && changes.milestoneId() == null;
        if (!(statusOnly && me.id.equals(task.assigneeId))) {
            access.managedProject(task.projectId, me);
        }

        // values before the change, to describe what was updated
        String oldTitle = task.title;
        String oldDescription = task.description;
        TaskStatus oldStatus = task.status;
        TaskType oldType = task.type;
        Priority oldPriority = task.priority;
        LocalDate oldDueDate = task.dueDate;
        String previous = task.assigneeId;
        String oldMilestoneId = task.milestoneId;

        apply(task, project, changes);
        boolean reassigned = !Objects.equals(previous, task.assigneeId);
        if (reassigned) {
            task.assignedById = task.assigneeId == null ? null : me.id;
        }
        tasks.save(task);

        milestoneProgress.sync(task.milestoneId);
        if (!Objects.equals(oldMilestoneId, task.milestoneId)) {
            milestoneProgress.sync(oldMilestoneId);
        }

        List<String> details = new ArrayList<>();
        if (!Objects.equals(oldTitle, task.title)) details.add("renamed from \"" + oldTitle + "\"");
        if (!Objects.equals(oldDescription, task.description)) details.add("description changed");
        if (oldStatus != task.status) details.add("status to " + label(task.status));
        if (oldType != task.type) details.add("type to " + label(task.type));
        if (oldPriority != task.priority) details.add("priority to " + label(task.priority));
        if (!Objects.equals(oldDueDate, task.dueDate)) details.add("due date to " + task.dueDate);
        if (!Objects.equals(oldMilestoneId, task.milestoneId)) details.add("milestone changed");
        if (reassigned) details.add(assigneeText(task.assigneeId));

        if (!details.isEmpty()) {
            activity.record(task.projectId, "TASK_UPDATED", me.name,
                    "updated task \"" + task.title + "\": " + String.join(", ", details));
        }

        if (reassigned) {
            notifyAssignee(task, project, me);
        }
    }

    public void delete(List<String> ids, User me) {
        List<Task> found = ids.stream().map(access::task).toList();
        // check every permission first, so a request never half succeeds
        found.forEach(task -> access.managedProject(task.projectId, me));
        found.forEach(task -> {
            comments.deleteByTaskId(task.id);
            tasks.delete(task);
            milestoneProgress.sync(task.milestoneId);
            activity.record(task.projectId, "TASK_DELETED", me.name, "deleted task \"" + task.title + "\"");
        });
    }

    public List<Comment> comments(String taskId, User me) {
        access.project(access.task(taskId).projectId, me);
        return comments.findByTaskIdOrderByCreatedAtAsc(taskId);
    }

    public Comment addComment(String taskId, User me, String content, List<String> mentions) {
        Task task = access.task(taskId);
        Project project = access.joinedProject(task.projectId, me);
        Comment comment = new Comment();
        comment.taskId = taskId;
        comment.userId = me.id;
        comment.content = content.trim();
        comments.save(comment);

        Set<String> memberIds = new HashSet<>(project.memberIds);
        memberIds.add(project.teamLead);
        mentionService.notifyMentions(mentions, memberIds, me.id, me.name,
                task.title, task.projectId, task.id);
        Set<String> mentioned = mentions == null ? new HashSet<>() : new HashSet<>(mentions);

        Set<String> recipients = new HashSet<>();
        recipients.add(task.assigneeId);
        recipients.add(project.teamLead);
        recipients.remove(null);
        recipients.remove(me.id);
        users.findAllById(recipients).forEach(user -> {
            // mentioned users already got a notification
            if (!mentioned.contains(user.id)) {
                notifications.send(user.id, "COMMENT_ADDED", "New comment on " + task.title,
                        me.name + " commented on this task", taskLink(task));
            }
            mail.send(user.email, "New comment on " + task.title, me.name + " wrote:\n\n" + comment.content);
        });
        return comment;
    }

    private void apply(Task task, Project project, Changes c) {
        if (c.title() != null) {
            if (c.title().isBlank()) {
                throw ApiException.badRequest("Title cannot be empty");
            }
            task.title = c.title().trim();
        }
        if (c.description() != null) task.description = c.description();
        if (c.status() != null) task.status = c.status();
        if (c.type() != null) task.type = c.type();
        if (c.priority() != null) task.priority = c.priority();
        if (c.assigneeId() != null) {
            if (c.assigneeId().isEmpty()) {
                task.assigneeId = null;
            } else if (project.memberIds.contains(c.assigneeId())) {
                task.assigneeId = c.assigneeId();
            } else {
                throw ApiException.badRequest("The assignee must be a project member");
            }
        }
        if (c.dueDate() != null && !c.dueDate().equals(task.dueDate)) {
            task.dueDate = c.dueDate();
            task.reminderSent = false;
        }
        if (c.milestoneId() != null) {
            if (c.milestoneId().isEmpty()) {
                task.milestoneId = null;
            } else if (milestones.findById(c.milestoneId())
                    .filter(m -> project.id.equals(m.projectId)).isPresent()) {
                task.milestoneId = c.milestoneId();
            } else {
                throw ApiException.badRequest("The milestone must belong to this project");
            }
        }
        task.updatedAt = Instant.now();
    }

    private void notifyAssignee(Task task, Project project, User by) {
        if (task.assigneeId == null || task.assigneeId.equals(by.id)) {
            return;
        }
        users.findById(task.assigneeId).ifPresent(user -> {
            notifications.send(user.id, "TASK_ASSIGNED", "New task: " + task.title,
                    by.name + " assigned you a task in " + project.name, taskLink(task));
            mail.send(user.email, "New task: " + task.title,
                    "Hi " + user.name + ",\n\n" + by.name + " assigned you \"" + task.title + "\" in " + project.name
                            + ".\nDue date: " + task.dueDate);
        });
    }

    // IN_PROGRESS becomes "in progress"
    private String label(Enum<?> value) {
        return value == null ? "none" : value.name().toLowerCase().replace('_', ' ');
    }

    private String assigneeText(String assigneeId) {
        if (assigneeId == null) {
            return "unassigned";
        }
        return "assigned to " + users.findById(assigneeId).map(user -> user.name).orElse("a member");
    }

    // must match the task details route in your React app
    private String taskLink(Task task) {
        return "/taskDetails?projectId=" + task.projectId + "&taskId=" + task.id;
    }
}