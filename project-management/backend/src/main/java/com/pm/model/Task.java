package com.pm.model;

import java.time.Instant;
import java.time.LocalDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
//For task
@Document("tasks")
public class Task {
    @Id public String id;
    @Indexed public String projectId;
    @Indexed public String milestoneId; // optional: the milestone this task belongs to
    public String title;
    public String description;
    public TaskStatus status = TaskStatus.TODO;
    public TaskType type = TaskType.TASK;
    public Priority priority = Priority.MEDIUM;
    @Indexed public String assigneeId;
    public String assignedById; // who assigned this task

    public LocalDate dueDate;
    public boolean reminderSent;
    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();
}