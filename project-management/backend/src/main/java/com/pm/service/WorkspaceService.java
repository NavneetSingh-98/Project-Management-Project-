package com.pm.service;

import com.pm.model.Project;
import com.pm.model.Role;
import com.pm.model.Task;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.CommentRepository;
import com.pm.repo.ProjectRepository;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import com.pm.repo.StoredImageRepository;
import com.pm.repo.WorkspaceRepository;
import com.pm.security.Tokens;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class WorkspaceService {
    private final WorkspaceRepository workspaces;
    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final CommentRepository comments;
    private final UserRepository users;
    private final StoredImageRepository images;
    private final AccessService access;
    private final MailService mail;
    private final String frontendUrl;

    public WorkspaceService(WorkspaceRepository workspaces, ProjectRepository projects, TaskRepository tasks,
                            CommentRepository comments, UserRepository users, AccessService access,
                            MailService mail, StoredImageRepository images,
                            @Value("${app.frontend-url}") String frontendUrl) {
        this.images = images;
        this.workspaces = workspaces;
        this.projects = projects;
        this.tasks = tasks;
        this.comments = comments;
        this.users = users;
        this.access = access;
        this.mail = mail;
        this.frontendUrl = frontendUrl;
    }

    public Workspace create(User owner, String name, String description, Role role) {
        Workspace workspace = new Workspace();
        workspace.name = name.trim();
        workspace.description = description;
        String base = workspace.name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
        workspace.slug = base + "-" + Tokens.random().substring(0, 8);
        workspace.ownerId = owner.id;
        workspace.members.add(new Workspace.Member(owner.id, role));
        return workspaces.save(workspace);
    }

    public void update(String id, User me, String name, String description) {
        Workspace workspace = access.adminWorkspace(id, me);
        workspace.name = name.trim();
        workspace.description = description;
        save(workspace);
    }

    public void delete(String id, User me) {
        Workspace workspace = access.adminWorkspace(id, me);
        for (Project project : projects.findByWorkspaceId(id)) {
            for (Task task : tasks.findByProjectId(project.id)) {
                comments.deleteByTaskId(task.id);
                tasks.delete(task);
            }
            projects.delete(project);
        }
        if (workspace.imageId != null) {
            images.deleteById(workspace.imageId);
        }
        workspaces.delete(workspace);
    }

    /** The person joins only after opening the emailed link, which proves they own the address. */
    public void invite(String id, User me, String email, Role role) {
        Workspace workspace = access.adminWorkspace(id, me);
        String address = AuthService.normalize(email);
        boolean alreadyIn = users.findByEmail(address)
                .map(u -> AccessService.isMember(workspace, u.id))
                .orElse(false);
        if (alreadyIn) {
            throw new ApiException(HttpStatus.CONFLICT, "This person is already a member");
        }
        String token = Tokens.random();
        Workspace.Invite invite = new Workspace.Invite();
        invite.email = address;
        invite.role = role;
        invite.tokenHash = Tokens.hash(token);
        invite.expiresAt = Instant.now().plus(Duration.ofDays(7));
        workspace.invites.removeIf(i -> i.email.equals(address));
        workspace.invites.add(invite);
        save(workspace);
        InviteEmail message = new InviteEmail(me.name, workspace.name, role, address, frontendUrl + "/?invite=" + token);
        boolean sent = mail.deliver(address, message.subject(), message.text(), message.html());
        if (!sent) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "The invitation email could not be sent. Check the email settings, then invite again.");
        }
    }

    public String accept(User me, String token) {
        String hash = Tokens.hash(token);
        Workspace workspace = workspaces.findByInvitesTokenHash(hash)
                .orElseThrow(() -> ApiException.badRequest("This invitation is no longer valid"));
        Workspace.Invite invite = workspace.invites.stream()
                .filter(i -> i.tokenHash.equals(hash))
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest("This invitation is no longer valid"));
        if (invite.expiresAt.isBefore(Instant.now())) {
            throw ApiException.badRequest("This invitation has expired");
        }
        if (!invite.email.equals(me.email)) {
            throw ApiException.forbidden("This invitation was sent to a different email address");
        }
        if (!AccessService.isMember(workspace, me.id)) {
            workspace.members.add(new Workspace.Member(me.id, invite.role));
        }
        workspace.invites.remove(invite);
        save(workspace);
        users.findById(workspace.ownerId).ifPresent(owner -> mail.send(owner.email,
                me.name + " joined " + workspace.name, me.name + " (" + me.email + ") accepted the invitation."));
        return workspace.id;
    }

    public void changeRole(String id, User me, String userId, Role role) {
        Workspace workspace = access.adminWorkspace(id, me);
        if (workspace.ownerId.equals(userId)) {
            throw ApiException.badRequest("The owner's role cannot be changed");
        }
        Workspace.Member member = workspace.members.stream()
                .filter(m -> m.userId.equals(userId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Member"));
        member.role = role;
        save(workspace);
    }

    public void removeMember(String id, User me, String userId) {
        Workspace workspace = access.adminWorkspace(id, me);
        if (workspace.ownerId.equals(userId)) {
            throw ApiException.badRequest("The owner cannot be removed");
        }
        if (!workspace.members.removeIf(m -> m.userId.equals(userId))) {
            throw ApiException.notFound("Member");
        }
        for (Project project : projects.findByWorkspaceId(id)) {
            project.memberIds.remove(userId);
            if (userId.equals(project.teamLead)) {
                project.teamLead = workspace.ownerId;
                project.memberIds.add(workspace.ownerId);
            }
            projects.save(project);
            for (Task task : tasks.findByProjectId(project.id)) {
                if (userId.equals(task.assigneeId)) {
                    task.assigneeId = null;
                    tasks.save(task);
                }
            }
        }

        save(workspace);
    }

    
    private void save(Workspace workspace) {

        workspace.updatedAt = Instant.now();
        
        workspaces.save(workspace);
    }
}
