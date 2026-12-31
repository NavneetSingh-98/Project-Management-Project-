
package com.pm.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pm.dto.inbox.InboxDtos.*;
import com.pm.model.Conversation;
import com.pm.model.Message;
import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.repo.ConversationRepository;
import com.pm.repo.MessageRepository;
import com.pm.repo.UserRepository;

@Service
public class InboxService {

    private final ConversationRepository conversations;
    private final MessageRepository messages;
    private final UserRepository users;
    private final MongoTemplate mongoTemplate;

    public InboxService(
            ConversationRepository conversations,
            MessageRepository messages,
            UserRepository users,
            MongoTemplate mongoTemplate
    ) {
        this.conversations = conversations;
        this.messages = messages;
        this.users = users;
        this.mongoTemplate = mongoTemplate;
    }

    // Create a new conversation or return an existing one.
    public ConversationResponse createConversation(
            User currentUser,
            CreateConversationRequest request
    ) {

        if (request == null ||
                isBlank(request.workspaceId()) ||
                isBlank(request.recipientId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Workspace ID and recipient ID are required"
            );
        }

        String currentUserId = currentUser.id;
        String recipientId = request.recipientId().trim();
        String workspaceId = request.workspaceId().trim();

        if (currentUserId.equals(recipientId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot start a conversation with yourself"
            );
        }

        Workspace workspace = mongoTemplate.findById(
                workspaceId,
                Workspace.class
        );

        if (workspace == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Workspace not found"
            );
        }

        // Both users must belong to this workspace.
        if (!isWorkspaceMember(workspace, currentUserId) ||
                !isWorkspaceMember(workspace, recipientId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Both users must be members of this workspace"
            );
        }

        if (users.findById(recipientId).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Recipient not found"
            );
        }

        List<String> participantIds = new ArrayList<>(
                List.of(currentUserId, recipientId)
        );

        Collections.sort(participantIds);

        String participantKey = String.join("_", participantIds);

        Conversation existing = conversations
                .findByWorkspaceIdAndParticipantKey(
                        workspaceId,
                        participantKey
                )
                .orElse(null);

        if (existing != null) {
            return toConversationResponse(existing, currentUserId);
        }

        Conversation conversation = new Conversation();

        conversation.workspaceId = workspaceId;
        conversation.participantIds = participantIds;
        conversation.participantKey = participantKey;
        conversation.createdBy = currentUserId;
        conversation.createdAt = Instant.now();
        conversation.updatedAt = Instant.now();
        conversation.lastMessage = "";
        conversation.lastMessageAt = Instant.now();

        try {
            conversation = conversations.save(conversation);
        } catch (DuplicateKeyException exception) {
            // Another request may have created the same conversation.
            conversation = conversations
                    .findByWorkspaceIdAndParticipantKey(
                            workspaceId,
                            participantKey
                    )
                    .orElseThrow(() -> exception);
        }

        return toConversationResponse(conversation, currentUserId);
    }

    // Get all conversations of the logged-in user.
    public List<ConversationResponse> getConversations(User currentUser) {

        return conversations
                .findByParticipantIdsContainingOrderByUpdatedAtDesc(
                        currentUser.id
                )
                .stream()
                .map(conversation ->
                        toConversationResponse(
                                conversation,
                                currentUser.id
                        )
                )
                .toList();
    }

    // Load the latest 100 messages.
    public List<MessageResponse> getMessages(
            User currentUser,
            String conversationId
    ) {

        getAccessibleConversation(currentUser.id, conversationId);

        List<Message> result = messages
                .findTop100ByConversationIdOrderByCreatedAtDesc(
                        conversationId
                );

        Collections.reverse(result);

        return result.stream()
                .map(this::toMessageResponse)
                .toList();
    }

    // Send a message.
    public MessageResponse sendMessage(
            User currentUser,
            String conversationId,
            SendMessageRequest request
    ) {

        if (request == null || isBlank(request.text())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot be empty"
            );
        }

        String text = request.text().trim();

        if (text.length() > 5000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot exceed 5000 characters"
            );
        }

        Conversation conversation = getAccessibleConversation(
                currentUser.id,
                conversationId
        );

        Message message = new Message();

        message.conversationId = conversationId;
        message.senderId = currentUser.id;
        message.text = text;
        message.createdAt = Instant.now();

        message = messages.save(message);

        // Update conversation preview and unread count.
        conversation.lastMessage = text;
        conversation.lastMessageAt = message.createdAt;
        conversation.updatedAt = message.createdAt;

        for (String participantId : conversation.participantIds) {

            if (!participantId.equals(currentUser.id)) {
                int unread = conversation.unreadCounts.getOrDefault(
                        participantId,
                        0
                );

                conversation.unreadCounts.put(
                        participantId,
                        unread + 1
                );
            }
        }

        conversations.save(conversation);

        return toMessageResponse(message);
    }

    // Mark messages as read for the current user.
    public void markAsRead(
            User currentUser,
            String conversationId
    ) {

        Conversation conversation = getAccessibleConversation(
                currentUser.id,
                conversationId
        );

        conversation.unreadCounts.put(currentUser.id, 0);

        conversations.save(conversation);
    }

    // Get total unread messages across all conversations.
    public UnreadCountResponse getUnreadCount(User currentUser) {

        List<Conversation> userConversations = conversations
                .findByParticipantIdsContainingOrderByUpdatedAtDesc(
                        currentUser.id
                );

        int total = userConversations.stream()
                .mapToInt(conversation ->
                        conversation.unreadCounts.getOrDefault(
                                currentUser.id,
                                0
                        )
                )
                .sum();

        return new UnreadCountResponse(total);
    }

    // Verify that a conversation belongs to the current user.
    private Conversation getAccessibleConversation(
            String userId,
            String conversationId
    ) {

        return conversations
                .findByIdAndParticipantIdsContaining(
                        conversationId,
                        userId
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conversation not found"
                ));
    }

    private boolean isWorkspaceMember(
            Workspace workspace,
            String userId
    ) {

        if (userId.equals(workspace.ownerId)) {
            return true;
        }

        return workspace.members != null &&
                workspace.members.stream().anyMatch(
                        member -> userId.equals(member.userId)
                );
    }

    private ConversationResponse toConversationResponse(
            Conversation conversation,
            String currentUserId
    ) {

        List<ParticipantDto> participantDtos = conversation.participantIds
                .stream()
                .map(id -> users.findById(id).orElse(null))
                .filter(user -> user != null)
                .map(user -> new ParticipantDto(
                        user.id,
                        user.name,
                        user.image
                ))
                .toList();

        int unread = conversation.unreadCounts.getOrDefault(
                currentUserId,
                0
        );

        return new ConversationResponse(
                conversation.id,
                conversation.workspaceId,
                participantDtos,
                conversation.lastMessage,
                conversation.lastMessageAt,
                conversation.updatedAt,
                unread
        );
    }

    private MessageResponse toMessageResponse(Message message) {

        return new MessageResponse(
                message.id,
                message.conversationId,
                message.senderId,
                message.text,
                message.createdAt
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
