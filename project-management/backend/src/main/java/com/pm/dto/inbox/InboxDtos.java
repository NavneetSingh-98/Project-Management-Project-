
package com.pm.dto.inbox;

import java.time.Instant;
import java.util.List;

public class InboxDtos {

    public record CreateConversationRequest(
            String workspaceId,
            String recipientId
    ) {}

    public record SendMessageRequest(
            String text
    ) {}

    public record ParticipantDto(
            String id,
            String name,
            String image
    ) {}

    public record ConversationResponse(
            String id,
            String workspaceId,
            List<ParticipantDto> participants,
            String lastMessage,
            Instant lastMessageAt,
            Instant updatedAt,
            int unreadCount
    ) {}

    public record MessageResponse(
            String id,
            String conversationId,
            String senderId,
            String text,
            Instant createdAt
    ) {}

    public record UnreadCountResponse(
            int unreadCount
    ) {}
}
