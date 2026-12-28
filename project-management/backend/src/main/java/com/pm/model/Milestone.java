
package com.pm.model;

import java.time.Instant;
import java.time.LocalDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("milestones")
public class Milestone {
    @Id
    public String id;

    @Indexed
    public String projectId;

    @Indexed
    public String workspaceId;

    public String title;
    public String description;
    public LocalDate dueDate;
    public boolean completed;
    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();
    public Instant completedAt;
}
