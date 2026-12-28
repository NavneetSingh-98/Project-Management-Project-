
package com.pm.web;

import com.pm.model.Milestone;
import com.pm.model.User;
import com.pm.service.MilestoneService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class MilestoneController {

    private final MilestoneService service;

    public MilestoneController(MilestoneService service) {
        this.service = service;
    }

    record MilestoneBody(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 2000) String description,
            @NotNull LocalDate dueDate,
            boolean completed
    ) {
        MilestoneService.Details details() {
            return new MilestoneService.Details(
                    title,
                    description,
                    dueDate,
                    completed
            );
        }
    }

    @GetMapping("/projects/{projectId}/milestones")
    public List<Milestone> getAll(
            @AuthenticationPrincipal User me,
            @PathVariable String projectId
    ) {
        return service.getAll(projectId, me);
    }

    @PostMapping("/projects/{projectId}/milestones")
    public Milestone create(
            @AuthenticationPrincipal User me,
            @PathVariable String projectId,
            @Valid @RequestBody MilestoneBody body
    ) {
        return service.create(projectId, me, body.details());
    }

    @PutMapping("/milestones/{id}")
    public Milestone update(
            @AuthenticationPrincipal User me,
            @PathVariable String id,
            @Valid @RequestBody MilestoneBody body
    ) {
        return service.update(id, me, body.details());
    }

    @DeleteMapping("/milestones/{id}")
    public void delete(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        service.delete(id, me);
    }
}
