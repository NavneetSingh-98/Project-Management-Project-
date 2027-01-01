package com.pm.activity;

import com.pm.repo.ActivityLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ActivityLogService {

    private static final Logger log = LoggerFactory.getLogger(ActivityLogService.class);

    private final ActivityLogRepository repository;

    public ActivityLogService(ActivityLogRepository repository) {
        this.repository = repository;
    }

    public void record(String projectId, String type, String userName, String message) {
        try {
            repository.save(new ActivityLog(null, projectId, type, userName, message, Instant.now()));
        } catch (Exception e) {
            // A failed log entry must not break the task action itself
            log.warn("Could not save activity for project {}", projectId, e);
        }
    }

    public List<ActivityLog> forProject(String projectId) {
        return repository.findTop100ByProjectIdOrderByCreatedAtDesc(projectId);
    }
}