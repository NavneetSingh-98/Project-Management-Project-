
package com.pm.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.pm.dto.inbox.InboxDtos.*;
import com.pm.model.User;
import com.pm.service.InboxService;

@RestController
@RequestMapping("/api/inbox")
public class InboxController {

    private final InboxService inboxService;

    public InboxController(InboxService inboxService) {
        this.inboxService = inboxService;
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse createConversation(
            @AuthenticationPrincipal User currentUser,
            @RequestBody CreateConversationRequest request
    ) {
        return inboxService.createConversation(
                currentUser,
                request
        );
    }

    @GetMapping("/conversations")
    public List<ConversationResponse> getConversations(
            @AuthenticationPrincipal User currentUser
    ) {
        return inboxService.getConversations(currentUser);
    }

    @GetMapping("/conversations/{id}/messages")
    public List<MessageResponse> getMessages(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String id
    ) {
        return inboxService.getMessages(currentUser, id);
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse sendMessage(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String id,
            @RequestBody SendMessageRequest request
    ) {
        return inboxService.sendMessage(
                currentUser,
                id,
                request
        );
    }

    @PatchMapping("/conversations/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAsRead(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String id
    ) {
        inboxService.markAsRead(currentUser, id);
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse getUnreadCount(
            @AuthenticationPrincipal User currentUser
    ) {
        return inboxService.getUnreadCount(currentUser);
    }
}
