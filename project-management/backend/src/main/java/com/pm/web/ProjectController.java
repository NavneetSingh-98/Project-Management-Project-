package com.pm.web;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.pm.model.Priority;
import com.pm.model.ProjectStatus;
import com.pm.model.User;
import com.pm.service.ProjectService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ProjectController {
    private final ProjectService service;

    public ProjectController(ProjectService service) {
        this.service = service;
    }

    record ProjectBody(@NotBlank @Size(max = 120) String name, @Size(max = 2000) String description,
                       ProjectStatus status, Priority priority,
                       @JsonProperty("start_date") LocalDate startDate,
                       @JsonProperty("end_date") LocalDate endDate,
                       @Min(0) @Max(100) int progress,
                       @JsonProperty("team_lead") String teamLead,
                       @JsonProperty("team_members") List<String> teamMembers) {
        ProjectService.Details details() {
            return new ProjectService.Details(name, description, status, priority, startDate, endDate, progress);
        }
    }

    record Member(@NotBlank @Email String email) {}

    @PostMapping("/workspaces/{workspaceId}/projects")
    public Map<String, String> create(@AuthenticationPrincipal User me, @PathVariable String workspaceId,
                                      @Valid @RequestBody ProjectBody body) {
        return Map.of("id", service.create(workspaceId, me, body.details(), body.teamLead(), body.teamMembers()));
    }

    @PutMapping("/projects/{id}")
    public void update(@AuthenticationPrincipal User me, @PathVariable String id,
                       @Valid @RequestBody ProjectBody body) {
        service.update(id, me, body.details());
    }

    @DeleteMapping("/projects/{id}")
    public void delete(@AuthenticationPrincipal User me, @PathVariable String id) {
        service.delete(id, me);
    }

    @PostMapping("/projects/{id}/members")
    public void addMember(@AuthenticationPrincipal User me, @PathVariable String id, @Valid @RequestBody Member body) {
        service.addMember(id, me, body.email());
    }
}
