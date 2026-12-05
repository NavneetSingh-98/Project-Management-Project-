package com.pm.web;

import com.pm.model.Role;
import com.pm.model.User;
import com.pm.service.ViewService;
import com.pm.service.WorkspaceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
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
public class WorkspaceController {
    private final WorkspaceService service;
    private final ViewService views;

    public WorkspaceController(WorkspaceService service, ViewService views) {
        this.service = service;
        this.views = views;
    }

    record Details(@NotBlank @Size(max = 80) String name, @Size(max = 500) String description) {}

    record Invite(@NotBlank @Email String email, @NotNull Role role) {}

    record Accept(@NotBlank String token) {}

    record ChangeRole(@NotNull Role role) {}

    // @GetMapping("/health")
    // public Map<String, String> health() {
    //     return Map.of("status", "UP");
    // }
    @GetMapping("/health")
public Map<String, String> health() {
    return Map.of(
        "status", "UP",
        "message", "Project Management Backend is running"
    );
}

    @GetMapping("/workspaces")
    public List<Map<String, Object>> list(@AuthenticationPrincipal User me) {
        return views.workspacesFor(me);
    }

    @PostMapping("/workspaces")
    public Map<String, String> create(@AuthenticationPrincipal User me, @Valid @RequestBody Details body) {
        return Map.of("id", service.create(me, body.name(), body.description(), Role.ADMIN).id);
    }

    @PutMapping("/workspaces/{id}")
    public void update(@AuthenticationPrincipal User me, @PathVariable String id, @Valid @RequestBody Details body) {
        service.update(id, me, body.name(), body.description());
    }

    @DeleteMapping("/workspaces/{id}")
    public void delete(@AuthenticationPrincipal User me, @PathVariable String id) {
        service.delete(id, me);
    }

    @PostMapping("/workspaces/{id}/invites")
    public void invite(@AuthenticationPrincipal User me, @PathVariable String id, @Valid @RequestBody Invite body) {
        service.invite(id, me, body.email(), body.role());
    }

    @PostMapping("/invites/accept")
    public Map<String, String> accept(@AuthenticationPrincipal User me, @Valid @RequestBody Accept body) {
        return Map.of("id", service.accept(me, body.token()));
    }

    @PutMapping("/workspaces/{id}/members/{userId}")
    public void changeRole(@AuthenticationPrincipal User me, @PathVariable String id, @PathVariable String userId,
                           @Valid @RequestBody ChangeRole body) {
        service.changeRole(id, me, userId, body.role());
    }

    @DeleteMapping("/workspaces/{id}/members/{userId}")
    public void removeMember(@AuthenticationPrincipal User me, @PathVariable String id, @PathVariable String userId) {
        service.removeMember(id, me, userId);
    }
}
