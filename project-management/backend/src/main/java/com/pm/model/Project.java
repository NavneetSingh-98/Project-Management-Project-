package com.pm.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("projects")
public class Project {
    @Id public String id;
    @Indexed public String workspaceId;
    public String name;
    public String description;
    public Priority priority = Priority.MEDIUM;
    public ProjectStatus status = ProjectStatus.ACTIVE;
    public LocalDate startDate;
    public LocalDate endDate;
    public String teamLead;
    public Set<String> memberIds = new LinkedHashSet<>();
    public Set<String> favoritedBy = new LinkedHashSet<>();
    public int progress;
    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();
}