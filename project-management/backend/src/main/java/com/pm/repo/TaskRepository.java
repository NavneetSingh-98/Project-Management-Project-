

package com.pm.repo;

import com.pm.model.Task;
import com.pm.model.TaskStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TaskRepository extends MongoRepository<Task, String> {

    List<Task> findByProjectId(String projectId);

    List<Task> findByProjectIdIn(Collection<String> projectIds);
    List<Task> findByMilestoneId(String milestoneId);
    List<Task> findByStatusNotAndReminderSentFalseAndDueDateLessThanEqual(
            TaskStatus status, LocalDate date
    );
}
