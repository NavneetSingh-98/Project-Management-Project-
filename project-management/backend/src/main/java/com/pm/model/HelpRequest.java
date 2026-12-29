package com.pm.model;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("help_requests")
public class HelpRequest {

    @Id
    public String id;

    @Indexed
    public String workspaceId;

    @Indexed
    public String projectId;

    @Indexed
    public String taskId;

    public String taskTitle;

    @Indexed
    public String createdBy;

    public String createdByName;

    public String problem;

    public String solution;

    // OPEN or RESOLVED
    public String status = "OPEN";

    public String supportRequestedBy;

    public String supportUserId;

    public Instant supportRequestedAt;

    public Instant createdAt = Instant.now();

    public Instant updatedAt = Instant.now();
}