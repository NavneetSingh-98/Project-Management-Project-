package com.pm.service;

import com.pm.model.Project;
import com.pm.model.Role;
import com.pm.model.Task;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.ProjectRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.WorkspaceRepository;
import org.springframework.stereotype.Service;

/** All permission rules live here. */
@Service
public class AccessService {
    private final WorkspaceRepository workspaces;
    private final ProjectRepository projects;
    private final TaskRepository tasks;

    public AccessService(WorkspaceRepository workspaces, ProjectRepository projects, TaskRepository tasks) {
        this.workspaces = workspaces;
        this.projects = projects;
        this.tasks = tasks;
    }

    public static boolean isMember(Workspace workspace, String userId) {
        return workspace.members.stream().anyMatch(m -> m.userId.equals(userId));
    }

    public static boolean isAdmin(Workspace workspace, String userId) {
        return workspace.members.stream().anyMatch(m -> m.userId.equals(userId) && m.role == Role.ADMIN);
    }

    public Workspace workspace(String id, User me) {
        // "not found" for outsiders, so ids cannot be probed
        return workspaces.findById(id)
                .filter(w -> isMember(w, me.id))
                .orElseThrow(() -> ApiException.notFound("Workspace"));
    }

    public Workspace adminWorkspace(String id, User me) {
        Workspace workspace = workspace(id, me);
        if (!isAdmin(workspace, me.id)) {
            throw ApiException.forbidden("Only a workspace admin can do this");
        }
        return workspace;
    }

    public Project project(String id, User me) {
        Project project = projects.findById(id).orElseThrow(() -> ApiException.notFound("Project"));
        workspace(project.workspaceId, me);
        return project;
    }

    /** Project lead or workspace admin. */
    public Project managedProject(String id, User me) {
        Project project = project(id, me);
        if (!me.id.equals(project.teamLead) && !isAdmin(workspace(project.workspaceId, me), me.id)) {
            throw ApiException.forbidden("Only the project lead or a workspace admin can do this");
        }
        return project;
    }

    /** Project member or workspace admin. */
    public Project joinedProject(String id, User me) {
        Project project = project(id, me);
        if (!project.memberIds.contains(me.id) && !isAdmin(workspace(project.workspaceId, me), me.id)) {
            throw ApiException.forbidden("You are not a member of this project");
        }
        return project;
    }

    public Task task(String id) {
        return tasks.findById(id).orElseThrow(() -> ApiException.notFound("Task"));
    }
}
