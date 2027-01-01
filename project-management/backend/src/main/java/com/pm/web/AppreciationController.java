package com.pm.web;

import com.pm.model.User;
import com.pm.service.AppreciationService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AppreciationController {

    private final AppreciationService service;

    public AppreciationController(AppreciationService service) {
        this.service = service;
    }

    record CreateBody(
            @NotBlank String toUserId,
            @NotBlank String emoji,
            @NotBlank @Size(max = 300) String message
    ) {}

    @GetMapping("/workspaces/{workspaceId}/appreciations")
    public List<AppreciationService.AppreciationView> getAll(
            @AuthenticationPrincipal User me,
            @PathVariable String workspaceId
    ) {
        return service.getAll(workspaceId, me);
    }

    @PostMapping("/workspaces/{workspaceId}/appreciations")
    public AppreciationService.AppreciationView create(
            @AuthenticationPrincipal User me,
            @PathVariable String workspaceId,
            @Valid @RequestBody CreateBody body
    ) {
        return service.create(
                workspaceId,
                me,
                body.toUserId(),
                body.emoji(),
                body.message()
        );
    }

    @DeleteMapping("/appreciations/{id}")
    public void delete(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        service.delete(id, me);
    }
}