
package com.pm.web;

import com.pm.model.User;
import com.pm.service.WorkloadService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workload")
public class WorkloadController {

    private final WorkloadService service;

    public WorkloadController(WorkloadService service) {
        this.service = service;
    }

    public record AssignBody(
            @NotNull String assigneeId
    ) {}

    @GetMapping("/workspace/{workspaceId}")
    public WorkloadService.WorkloadDashboard getWorkspaceWorkload(
            @AuthenticationPrincipal User me,
            @PathVariable String workspaceId
    ) {
        return service.getWorkspaceWorkload(workspaceId, me);
    }

    @GetMapping("/recommendations/{taskId}")
    public List<WorkloadService.Recommendation> getRecommendations(
            @AuthenticationPrincipal User me,
            @PathVariable String taskId
    ) {
        return service.recommendMembers(taskId, me);
    }

    @PatchMapping("/tasks/{taskId}/assignee")
    public WorkloadService.AssignmentResult reassignTask(
            @AuthenticationPrincipal User me,
            @PathVariable String taskId,
            @Valid @RequestBody AssignBody body
    ) {
        return service.reassignTask(
                taskId,
                body.assigneeId(),
                me
        );
    }
}
