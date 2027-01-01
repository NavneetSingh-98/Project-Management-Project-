package com.pm.service;

import com.pm.model.Appreciation;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.AppreciationRepository;
import com.pm.repo.UserRepository;
import com.pm.repo.WorkspaceRepository;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AppreciationService {

    private final AppreciationRepository appreciations;
    private final WorkspaceRepository workspaces;
    private final UserRepository users;

    private static final Set<String> ALLOWED_EMOJIS =
            Set.of("👏", "🚀", "⭐", "❤️", "🔥");

    public AppreciationService(
            AppreciationRepository appreciations,
            WorkspaceRepository workspaces,
            UserRepository users
    ) {
        this.appreciations = appreciations;
        this.workspaces = workspaces;
        this.users = users;
    }

    public record AppreciationView(
            String id,
            String from,
            String to,
            String fromUserId,
            String toUserId,
            String emoji,
            String message,
            Instant createdAt
    ) {}

    private Workspace getWorkspace(String workspaceId, User me) {
        Workspace workspace = workspaces.findById(workspaceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Workspace not found"
                ));

        boolean isMember = me.id.equals(workspace.ownerId)
                || (workspace.members != null && workspace.members.stream()
                .anyMatch(member -> me.id.equals(member.userId)));

        if (!isMember) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not a member of this workspace"
            );
        }

        return workspace;
    }

    public List<AppreciationView> getAll(
            String workspaceId,
            User me
    ) {
        getWorkspace(workspaceId, me);

        return appreciations
                .findByWorkspaceIdOrderByCreatedAtDesc(workspaceId)
                .stream()
                .map(this::toView)
                .toList();
    }

    public AppreciationView create(
            String workspaceId,
            User me,
            String toUserId,
            String emoji,
            String message
    ) {
        Workspace workspace = getWorkspace(workspaceId, me);

        if (toUserId.equals(me.id)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot appreciate yourself"
            );
        }

        if (!ALLOWED_EMOJIS.contains(emoji)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid appreciation emoji"
            );
        }

        boolean recipientIsMember = toUserId.equals(workspace.ownerId)
                || (workspace.members != null && workspace.members.stream()
                .anyMatch(member -> toUserId.equals(member.userId)));

        if (!recipientIsMember) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Recipient is not a workspace member"
            );
        }

        User recipient = users.findById(toUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Recipient not found"
                ));

        Appreciation appreciation = new Appreciation();
        appreciation.workspaceId = workspaceId;
        appreciation.fromUserId = me.id;
        appreciation.toUserId = recipient.id;
        appreciation.emoji = emoji;
        appreciation.message = message.trim();
        appreciation.createdAt = Instant.now();

        appreciations.save(appreciation);

        return toView(appreciation);
    }

    public void delete(String id, User me) {
        Appreciation appreciation = appreciations.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Appreciation not found"
                ));

        getWorkspace(appreciation.workspaceId, me);

        if (!me.id.equals(appreciation.fromUserId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only delete your own appreciation"
            );
        }

        appreciations.delete(appreciation);
    }

    private AppreciationView toView(Appreciation item) {
        String from = users.findById(item.fromUserId)
                .map(user -> user.name)
                .orElse("Former member");

        String to = users.findById(item.toUserId)
                .map(user -> user.name)
                .orElse("Former member");

        return new AppreciationView(
                item.id,
                from,
                to,
                item.fromUserId,
                item.toUserId,
                item.emoji,
                item.message,
                item.createdAt
        );
    }
}