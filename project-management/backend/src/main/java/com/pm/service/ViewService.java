package com.pm.service;

import com.pm.model.Comment;
import com.pm.model.Project;
import com.pm.model.Task;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.ProjectRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import com.pm.repo.WorkspaceRepository;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/** Builds the JSON in the shape the React app already uses. Password hashes never leave the server. */
@Service
public class ViewService {
    private final WorkspaceRepository workspaces;
    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final UserRepository users;

    public ViewService(WorkspaceRepository workspaces, ProjectRepository projects, TaskRepository tasks,
                       UserRepository users) {
        this.workspaces = workspaces;
        this.projects = projects;
        this.tasks = tasks;
        this.users = users;
    }

    public static Map<String, Object> user(User user) {
        if (user == null) return null;
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", user.id);
        view.put("name", user.name);
        view.put("email", user.email);
        view.put("image", user.image);
        return view;
    }

    public List<Map<String, Object>> workspacesFor(User me) {
        return workspaces.findByMembersUserId(me.id).stream().map(this::workspace).toList();
    }

    public List<Map<String, Object>> comments(List<Comment> comments) {
        return comments.stream().map(this::comment).toList();
    }

    public Map<String, Object> comment(Comment comment) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", comment.id);
        view.put("content", comment.content);
        view.put("createdAt", comment.createdAt);
        view.put("user", user(users.findById(comment.userId).orElse(null)));
        return view;
    }

    private Map<String, Object> workspace(Workspace w) {
        Map<String, User> people = new HashMap<>();
        users.findAllById(w.members.stream().map(m -> m.userId).toList()).forEach(u -> people.put(u.id, u));

        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", w.id);
        view.put("name", w.name);
        view.put("slug", w.slug);
        view.put("description", w.description);
        view.put("ownerId", w.ownerId);
        view.put("image_url", w.imageId == null ? "" : "/api/images/" + w.imageId);
        view.put("createdAt", w.createdAt);
        view.put("updatedAt", w.updatedAt);
        view.put("membersCount", w.members.size());
        view.put("owner", user(people.get(w.ownerId)));
        view.put("members", w.members.stream().map(m -> {
            Map<String, Object> member = new LinkedHashMap<>();
            member.put("id", w.id + ":" + m.userId);
            member.put("userId", m.userId);
            member.put("workspaceId", w.id);
            member.put("role", m.role);
            member.put("user", user(people.get(m.userId)));
            return member;
        }).toList());
        view.put("projects", projects.findByWorkspaceId(w.id).stream().map(p -> project(p, people)).toList());
        return view;
    }

    private Map<String, Object> project(Project p, Map<String, User> people) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", p.id);
        view.put("workspaceId", p.workspaceId);
        view.put("name", p.name);
        view.put("description", p.description);
        view.put("priority", p.priority);
        view.put("status", p.status);
        view.put("start_date", p.startDate);
        view.put("end_date", p.endDate);
        view.put("team_lead", p.teamLead);
        view.put("progress", p.progress);
        view.put("createdAt", p.createdAt);
        view.put("updatedAt", p.updatedAt);
        view.put("members", p.memberIds.stream().map(userId -> {
            Map<String, Object> member = new LinkedHashMap<>();
            member.put("id", p.id + ":" + userId);
            member.put("userId", userId);
            member.put("projectId", p.id);
            member.put("user", user(people.get(userId)));
            return member;
        }).toList());
        view.put("tasks", tasks.findByProjectId(p.id).stream().map(t -> task(t, people)).toList());
        return view;
    }

    private Map<String, Object> task(Task t, Map<String, User> people) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", t.id);
        view.put("projectId", t.projectId);
        view.put("title", t.title);
        view.put("description", t.description);
        view.put("status", t.status);
        view.put("type", t.type);
        view.put("priority", t.priority);
        view.put("assigneeId", t.assigneeId);
        view.put("assignee", t.assigneeId == null ? null : user(people.get(t.assigneeId)));
        view.put("due_date", t.dueDate);
        view.put("createdAt", t.createdAt);
        view.put("updatedAt", t.updatedAt);
        return view;
    }
}
