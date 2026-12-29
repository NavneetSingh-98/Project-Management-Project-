package com.pm.model;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("solution_knowledge")
public class SolutionKnowledge {

    @Id
    public String id;

    @Indexed
    public String workspaceId;

    @Indexed
    public String projectId;

    public String taskId;

    public String taskTitle;

    public String problem;

    public String normalizedProblem;

    public String solution;

    @Indexed
    public String solvedByUserId;

    public String solvedByName;

    public Instant createdAt = Instant.now();
}