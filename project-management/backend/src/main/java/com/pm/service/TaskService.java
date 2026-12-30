package com.pm.service;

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
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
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

    public TaskService(TaskRepository tasks, CommentRepository comments, UserRepository users,
                       AccessService access, MailService mail,
                       NotificationService notifications, MentionService mentionService) {
        this.tasks = tasks;
        this.comments = comments;
        this.users = users;
        this.access = access;
        this.mail = mail;
        this.notifications = notifications;
        this.mentionService = mentionService;
    }

    /** A null field means "leave unchanged". An empty assigneeId means "unassign". */
    public record Changes(String title, String description, TaskStatus status, TaskType type,
                          Priority priority, String assigneeId, LocalDate dueDate) {}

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
        notifyAssignee(task, project, me);
        return task.id;
    }

    public void update(String id, User me, Changes changes) {
        Task task = access.task(id);
        Project project = access.project(task.projectId, me);
        // The assignee may change the status. Anything else needs the lead or an admin.
        boolean statusOnly = changes.title() == null && changes.description() == null && changes.type() == null
                && changes.priority() == null && changes.assigneeId() == null && changes.dueDate() == null;
        if (!(statusOnly && me.id.equals(task.assigneeId))) {
            access.managedProject(task.projectId, me);
        }
        String previous = task.assigneeId;
        apply(task, project, changes);
        boolean reassigned = !Objects.equals(previous, task.assigneeId);
        if (reassigned) {
            task.assignedById = task.assigneeId == null ? null : me.id;
        }
        tasks.save(task);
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

    // must match the task details route in your React app
    private String taskLink(Task task) {
        return "/taskDetails?projectId=" + task.projectId + "&taskId=" + task.id;
    }
}