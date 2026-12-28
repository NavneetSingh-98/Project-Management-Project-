package com.pm.service;

import com.pm.model.Comment;
import com.pm.model.Task;
import com.pm.model.User;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

/** Keeps a copy of deleted tasks for a short time so they can be restored. */
@Service
public class TrashService {
    private static final Duration KEEP = Duration.ofMinutes(10);

    @Document("task_trash")
    public record Trash(@Id String id, String userId, List<Task> tasks,
                        List<Comment> comments, Instant deletedAt) {}

    private final MongoTemplate mongo;
    private final AccessService access;
    private final TaskService taskService;

    public TrashService(MongoTemplate mongo, AccessService access, TaskService taskService) {
        this.mongo = mongo;
        this.access = access;
        this.taskService = taskService;
    }

    public String delete(List<String> ids, User me) {
        List<Task> tasks = ids.stream().distinct().map(access::task).toList();
        tasks.forEach(task -> access.managedProject(task.projectId, me));

        List<Comment> comments = mongo.find(
                Query.query(Criteria.where("taskId").in(ids)), Comment.class);

        // clean up old copies
        mongo.remove(Query.query(Criteria.where("deletedAt").lt(Instant.now().minus(KEEP))), Trash.class);

        // save the copy first, so nothing is lost if deleting fails
        Trash trash = mongo.insert(new Trash(null, me.id, tasks, comments, Instant.now()));
        taskService.delete(tasks.stream().map(task -> task.id).toList(), me);
        return trash.id();
    }

    public void restore(String batchId, User me) {
        Trash trash = mongo.findById(batchId, Trash.class);
        if (trash == null || !trash.userId().equals(me.id)
                || trash.deletedAt().isBefore(Instant.now().minus(KEEP))) {
            throw ApiException.badRequest("This delete can no longer be undone");
        }
        trash.tasks().forEach(task -> access.managedProject(task.projectId, me));

        trash.tasks().forEach(mongo::save);
        trash.comments().forEach(mongo::save);
        mongo.remove(trash);
    }
}