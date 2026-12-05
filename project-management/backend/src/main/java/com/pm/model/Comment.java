package com.pm.model;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("comments")
public class Comment {
    @Id public String id;
    @Indexed public String taskId;
    public String userId;
    public String content;
    public Instant createdAt = Instant.now();
}
