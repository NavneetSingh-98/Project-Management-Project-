package com.pm.web;

import com.pm.model.User;
import com.pm.service.RiskExplainer;
import com.pm.service.RiskService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class RiskController {
    private final RiskService service;
    private final RiskExplainer explainer;

    public RiskController(RiskService service, RiskExplainer explainer) {
        this.service = service;
        this.explainer = explainer;
    }

    @GetMapping("/projects/{projectId}/risk")
    public RiskService.Risk risk(@AuthenticationPrincipal User me, @PathVariable String projectId) {
        // check() runs first because it verifies the user's permission
        return explainer.explain(projectId, service.check(projectId, me));
    }
}