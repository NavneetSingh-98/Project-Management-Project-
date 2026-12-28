package com.pm.web;

import com.pm.model.User;
import com.pm.service.GitHubService;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api")
public class GitHubController {
    private final GitHubService service;

    public GitHubController(GitHubService service) {
        this.service = service;
    }

    @GetMapping("/projects/{projectId}/github")
    public Map<String, String> config(@AuthenticationPrincipal User me, @PathVariable String projectId) {
        return view(service.config(projectId, me));
    }

    @PostMapping("/projects/{projectId}/github")
    public Map<String, String> connect(@AuthenticationPrincipal User me, @PathVariable String projectId) {
        return view(service.connect(projectId, me));
    }

    @GetMapping("/tasks/{taskId}/commits")
    public List<GitHubService.CommitLink> commits(@AuthenticationPrincipal User me, @PathVariable String taskId) {
        return service.commits(taskId, me);
    }

    @PostMapping("/github/webhook/{projectId}")
    public void webhook(@PathVariable String projectId,
                        @RequestHeader("X-GitHub-Event") String event,
                        @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
                        @RequestBody byte[] body) {
        service.handle(projectId, event, signature, body);
    }

    private Map<String, String> view(GitHubService.Config config) {
        if (config == null) return Map.of();
        String url = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/github/webhook/")
                .path(config.projectId())
                .toUriString();
        // Hosts like Render handle HTTPS in front of the app
        if (!url.contains("localhost")) url = url.replaceFirst("^http:", "https:");
        return Map.of("webhookUrl", url, "secret", config.secret());
    }
}