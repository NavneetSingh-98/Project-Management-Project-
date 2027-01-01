package com.pm.web;

import com.pm.activity.ActivityLog;
import com.pm.activity.ActivityLogService;
import com.pm.model.User;
import com.pm.service.AccessService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ActivityController {
    private final ActivityLogService activity;
    private final AccessService access;

    public ActivityController(ActivityLogService activity, AccessService access) {
        this.activity = activity;
        this.access = access;
    }

    @GetMapping("/projects/{projectId}/activity")
    public List<ActivityLog> list(@AuthenticationPrincipal User me, @PathVariable String projectId) {
        // throws if this user may not see the project
        access.project(projectId, me);
        return activity.forProject(projectId);
    }
}