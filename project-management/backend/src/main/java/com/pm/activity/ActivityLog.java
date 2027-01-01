package com.pm.activity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("activity_logs")
public record ActivityLog(
        @Id String id,
        String projectId,
        String type,
        String userName,
        String message,
        Instant createdAt) {
}