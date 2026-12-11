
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

    public WorkspaceService(
            WorkspaceRepository workspaces,
            ProjectRepository projects,
            TaskRepository tasks,
            CommentRepository comments,
            UserRepository users,
            AccessService access,
            MailService mail,
            StoredImageRepository images,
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

    // Normalize email addresses consistently
    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return "";
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    public Workspace create(User owner, String name, String description, Role role) {

        Workspace workspace = new Workspace();

        workspace.name = name.trim();
        workspace.description = description;

        String base = workspace.name
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-");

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

    // Send workspace invitation
    public void invite(String id, User me, String email, Role role) {

        Workspace workspace = access.adminWorkspace(id, me);

        String address = normalizeEmail(email);

        if (address.isBlank()) {
            throw ApiException.badRequest("Please enter a valid email address");
        }

        boolean alreadyIn = users.findByEmail(address)
                .map(user -> AccessService.isMember(workspace, user.id))
                .orElse(false);

        if (alreadyIn) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "This person is already a member"
            );
        }

        String token = Tokens.random();

        Workspace.Invite invite = new Workspace.Invite();

        invite.email = address;
        invite.role = role;
        invite.tokenHash = Tokens.hash(token);
        invite.expiresAt = Instant.now().plus(Duration.ofDays(7));

        // Replace any previous invitation for this email
        workspace.invites.removeIf(existing ->
                existing.email != null &&
                normalizeEmail(existing.email).equals(address)
        );

        workspace.invites.add(invite);

        save(workspace);

        String invitationLink = frontendUrl + "/?invite=" + token;

        InviteEmail message = new InviteEmail(
                me.name,
                workspace.name,
                role,
                address,
                invitationLink
        );

        boolean sent = mail.deliver(
                address,
                message.subject(),
                message.text(),
                message.html()
        );

        if (!sent) {
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "The invitation email could not be sent. Check the email settings, then invite again."
            );
        }
    }

    // Accept workspace invitation
    public String accept(User me, String token) {

        // Validate logged-in user
        if (me == null || me.id == null ||
                me.email == null || me.email.isBlank()) {

            throw ApiException.forbidden(
                    "Please log in with a valid account"
            );
        }

        if (token == null || token.isBlank()) {
            throw ApiException.badRequest(
                    "Invitation token is missing"
            );
        }

        String hash = Tokens.hash(token);

        // Find workspace using invitation token
        Workspace workspace = workspaces.findByInvitesTokenHash(hash)
                .orElseThrow(() -> ApiException.badRequest(
                        "This invitation is no longer valid"
                ));

        Workspace.Invite invite = workspace.invites.stream()
                .filter(existing ->
                        existing.tokenHash != null &&
                        existing.tokenHash.equals(hash)
                )
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest(
                        "This invitation is no longer valid"
                ));

        // Check expiration
        if (invite.expiresAt == null ||
                invite.expiresAt.isBefore(Instant.now())) {

            throw ApiException.badRequest(
                    "This invitation has expired"
            );
        }

        // Normalize both email addresses before comparing
        String invitedEmail = normalizeEmail(invite.email);
        String loggedInEmail = normalizeEmail(me.email);

        if (invitedEmail.isBlank() ||
                !invitedEmail.equals(loggedInEmail)) {

            throw ApiException.forbidden(
                    "This invitation was sent to a different email address. " +
                    "Please log in using " + invitedEmail
            );
        }

        // Check whether the user is already a workspace member
        boolean alreadyMember = AccessService.isMember(
                workspace,
                me.id
        );

        // Add accepted user to workspace members
        if (!alreadyMember) {

            workspace.members.add(
                    new Workspace.Member(
                            me.id,
                            invite.role
                    )
            );
        }

        // Remove invitation after successful acceptance
        workspace.invites.remove(invite);

        // Persist updated workspace
        save(workspace);

        // Notify workspace owner
        users.findById(workspace.ownerId).ifPresent(owner ->
                mail.send(
                        owner.email,
                        me.name + " joined " + workspace.name,
                        me.name + " (" + me.email +
                                ") accepted the invitation."
                )
        );

        return workspace.id;
    }

    public void changeRole(
            String id,
            User me,
            String userId,
            Role role) {

        Workspace workspace = access.adminWorkspace(id, me);

        if (workspace.ownerId.equals(userId)) {
            throw ApiException.badRequest(
                    "The owner's role cannot be changed"
            );
        }

        Workspace.Member member = workspace.members.stream()
                .filter(existing -> existing.userId.equals(userId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Member"));

        member.role = role;

        save(workspace);
    }

    public void removeMember(
            String id,
            User me,
            String userId) {

        Workspace workspace = access.adminWorkspace(id, me);

        if (workspace.ownerId.equals(userId)) {
            throw ApiException.badRequest(
                    "The owner cannot be removed"
            );
        }

        if (!workspace.members.removeIf(
                member -> member.userId.equals(userId))) {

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
