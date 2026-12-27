package com.pm.notification; // change to your package

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "notifications")
public record Notification(
        @Id String id,
        @Indexed String userId,   // who receives it
        String type,              // TASK_ASSIGNED, COMMENT_ADDED
        String title,
        String message,
        String link,              // frontend route to open on click
        boolean read,
        Instant createdAt
) {
    public static Notification create(String userId, String type, String title, String message, String link) {
        return new Notification(null, userId, type, title, message, link, false, Instant.now());
    }

    public Notification markRead() {
        return new Notification(id, userId, type, title, message, link, true, createdAt);
    }
}