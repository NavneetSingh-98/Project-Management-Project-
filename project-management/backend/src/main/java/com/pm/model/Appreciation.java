package com.pm.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("appreciations")
public class Appreciation {

    @Id
    public String id;

    @Indexed
    public String workspaceId;

    public String fromUserId;
    public String toUserId;
    public String emoji;
    public String message;

    public Instant createdAt = Instant.now();

    public Appreciation() {}
}