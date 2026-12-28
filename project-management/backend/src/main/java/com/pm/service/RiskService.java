package com.pm.service;

import com.pm.model.Project;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.model.User;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

@Service
public class RiskService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final MongoTemplate mongo;
    private final AccessService access;

    public RiskService(MongoTemplate mongo, AccessService access) {
        this.mongo = mongo;
        this.access = access;
    }

    public record Risk(String level, int openTasks, int overdueTasks, Long daysLeft,
                       String summary, List<String> suggestions) {}

    public Risk check(String projectId, User me) {
        Project project = access.project(projectId, me); // checks permission
        List<Task> all = mongo.find(Query.query(Criteria.where("projectId").is(projectId)), Task.class);

        LocalDate today = LocalDate.now(ZONE);
        List<Task> open = all.stream().filter(t -> t.status != TaskStatus.DONE).toList();
        int overdue = (int) open.stream()
                .filter(t -> t.dueDate != null && t.dueDate.isBefore(today))
                .count();
        long doneThisWeek = all.stream()
                .filter(t -> t.status == TaskStatus.DONE && t.updatedAt != null
                        && t.updatedAt.isAfter(java.time.Instant.now().minus(7, ChronoUnit.DAYS)))
                .count();

        // CHANGE: use the end date field from your Project.java
        LocalDate endDate = project.endDate;
        Long daysLeft = endDate == null ? null : ChronoUnit.DAYS.between(today, endDate);

        if (open.isEmpty()) {
            String text = all.isEmpty() ? "There are no tasks yet." : "All tasks are completed.";
            return new Risk("LOW", 0, 0, daysLeft, text, List.of());
        }

        double pace = doneThisWeek / 7.0;
        double needed = daysLeft == null ? 0 : (double) open.size() / Math.max(daysLeft, 1);
        // with no recent history, assume one task every two days
        double expected = pace > 0 ? pace : 0.5;

        String level = "LOW";
        if ((daysLeft != null && daysLeft < 0) || needed > expected * 2 || overdue >= open.size() * 0.3 && overdue > 0) {
            level = "HIGH";
        } else if (needed > expected || overdue > 0) {
            level = "MEDIUM";
        }

        String summary = String.format(Locale.ENGLISH,
                "%d open tasks, %d overdue. %d completed in the last 7 days.", open.size(), overdue, doneThisWeek);
        if (daysLeft != null && daysLeft >= 0) {
            summary += String.format(Locale.ENGLISH, " The team needs %.1f tasks a day to finish on time.", needed);
        }

        List<String> suggestions = new ArrayList<>();
        if (overdue > 0) suggestions.add("Finish the overdue tasks first");
        if (daysLeft != null && daysLeft < 0) suggestions.add("Set a new, realistic end date");
        if (needed > expected) suggestions.add("Move less important tasks to a later date or add help");
        if (daysLeft == null) suggestions.add("Add a project end date for a better estimate");

        return new Risk(level, open.size(), overdue, daysLeft, summary, suggestions);
    }
}