package com.pm.web;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.pm.model.Priority;
import com.pm.model.TaskStatus;
import com.pm.model.TaskType;
import com.pm.model.User;
import com.pm.service.TaskService;
import com.pm.service.ViewService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TaskController {
    private final TaskService service;
    private final ViewService views;

    public TaskController(TaskService service, ViewService views) {
        this.service = service;
        this.views = views;
    }

    record TaskBody(@Size(max = 200) String title, @Size(max = 4000) String description, TaskStatus status,
                    TaskType type, Priority priority, String assigneeId,
                    @JsonProperty("due_date") LocalDate dueDate,
                    String milestoneId) {
        TaskService.Changes changes() {
            return new TaskService.Changes(title, description, status, type, priority, assigneeId, dueDate,
                    milestoneId);
        }
    }

    record DeleteTasks(@NotEmpty List<String> ids) {}

    // CHANGED: added mentions User Can mention to each other
    record CommentBody(@NotBlank @Size(max = 2000) String content,
                       @Size(max = 20) List<String> mentions) {}

    @PostMapping("/projects/{projectId}/tasks")
    public Map<String, String> create(@AuthenticationPrincipal User me, @PathVariable String projectId,
                                      @Valid @RequestBody TaskBody body) {
        return Map.of("id", service.create(projectId, me, body.changes()));
    }

    @PatchMapping("/tasks/{id}")
    public void update(@AuthenticationPrincipal User me, @PathVariable String id, @Valid @RequestBody TaskBody body) {
        service.update(id, me, body.changes());
    }

    @PostMapping("/tasks/delete")
    public void delete(@AuthenticationPrincipal User me, @Valid @RequestBody DeleteTasks body) {
        service.delete(body.ids(), me);
    }

    @GetMapping("/tasks/{id}/comments")
    public List<Map<String, Object>> comments(@AuthenticationPrincipal User me, @PathVariable String id) {
        return views.comments(service.comments(id, me));
    }

    @PostMapping("/tasks/{id}/comments")
    public Map<String, Object> addComment(@AuthenticationPrincipal User me, @PathVariable String id,
                                          @Valid @RequestBody CommentBody body) {
        // CHANGED: pass mentions to the service
        return views.comment(service.addComment(id, me, body.content(), body.mentions()));
    }
}