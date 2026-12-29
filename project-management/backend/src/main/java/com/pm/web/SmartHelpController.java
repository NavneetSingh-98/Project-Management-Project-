package com.pm.web;

import com.pm.model.HelpRequest;
import com.pm.model.User;
import com.pm.service.SmartHelpService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class SmartHelpController {

    private final SmartHelpService smartHelp;

    public SmartHelpController(SmartHelpService smartHelp) {
        this.smartHelp = smartHelp;
    }

    // ---------------------------------------------
    // CREATE HELP REQUEST
    // POST /api/help/stuck
    // ---------------------------------------------

    public record CreateHelpRequest(
            @NotBlank String taskId,
            @NotBlank
            @Size(max = 5000)
            String problem
    ) {}

    @PostMapping("/help/stuck")
    public HelpRequest createHelpRequest(
            @Valid @RequestBody CreateHelpRequest body,
            @AuthenticationPrincipal User me
    ) {
        return smartHelp.createHelpRequest(
                body.taskId(),
                body.problem(),
                me
        );
    }

    // ---------------------------------------------
    // SEARCH SIMILAR SOLUTIONS
    // POST /api/help/search
    // ---------------------------------------------

    public record SearchHelpRequest(
            @NotBlank String helpRequestId,
            @NotBlank String taskId,
            @NotBlank
            @Size(max = 5000)
            String problem
    ) {}

    @PostMapping("/help/search")
    public SmartHelpService.SearchResponse searchSolutions(
            @Valid @RequestBody SearchHelpRequest body,
            @AuthenticationPrincipal User me
    ) {
        return smartHelp.searchSolutions(
                body.helpRequestId(),
                body.taskId(),
                body.problem(),
                me
        );
    }

    // ---------------------------------------------
    // REQUEST TEAMMATE SUPPORT
    // POST /api/help/{id}/request-support
    // ---------------------------------------------

    public record SupportRequest(
            @NotBlank String userId
    ) {}

    @PostMapping("/help/{id}/request-support")
    public HelpRequest requestSupport(
            @PathVariable String id,
            @Valid @RequestBody SupportRequest body,
            @AuthenticationPrincipal User me
    ) {
        return smartHelp.requestSupport(
                id,
                body.userId(),
                me
        );
    }

    // ---------------------------------------------
    // RESOLVE HELP REQUEST
    // POST /api/help/{id}/resolve
    // ---------------------------------------------

    public record ResolveHelpRequest(
            @NotBlank
            @Size(max = 10000)
            String solution
    ) {}

    @PostMapping("/help/{id}/resolve")
    public HelpRequest resolveRequest(
            @PathVariable String id,
            @Valid @RequestBody ResolveHelpRequest body,
            @AuthenticationPrincipal User me
    ) {
        return smartHelp.resolveRequest(
                id,
                body.solution(),
                me
        );
    }
}