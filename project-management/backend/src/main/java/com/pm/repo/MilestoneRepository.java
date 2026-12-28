
package com.pm.repo;

import com.pm.model.Milestone;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface MilestoneRepository extends MongoRepository<Milestone, String> {

    List<Milestone> findByProjectIdOrderByDueDateAsc(String projectId);

    void deleteByProjectId(String projectId);
}
