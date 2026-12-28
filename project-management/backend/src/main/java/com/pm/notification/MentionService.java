package com.pm.notification;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class MentionService {
    private final NotificationService notifications;

    public MentionService(NotificationService notifications) {
        this.notifications = notifications;
    }

    public void notifyMentions(List<String> mentions, Set<String> memberIds,
                               String authorId, String authorName,
                               String taskTitle, String projectId, String taskId) {
        if (mentions == null || mentions.isEmpty()) return;

        // Check this matches your task page route
        String link = "/taskDetails?projectId=" + projectId + "&taskId=" + taskId;

        mentions.stream()
                .filter(Objects::nonNull)
                .distinct()
                .filter(memberIds::contains)          // only project members
                .filter(id -> !id.equals(authorId))   // not yourself
                .forEach(id -> notifications.send(
                        id,
                        "MENTION",
                        "You were mentioned",
                        authorName + " mentioned you in " + taskTitle,
                        link));
    }
}