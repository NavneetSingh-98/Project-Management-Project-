package com.pm.repo;

import com.pm.activity.ActivityLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ActivityLogRepository extends MongoRepository<ActivityLog, String> {

    // Latest 100 entries of one project, newest first
    List<ActivityLog> findTop100ByProjectIdOrderByCreatedAtDesc(String projectId);
}