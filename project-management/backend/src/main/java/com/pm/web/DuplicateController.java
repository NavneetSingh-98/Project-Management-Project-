package com.pm.web;

import com.pm.model.User;
import com.pm.service.DuplicateService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class DuplicateController {
    private final DuplicateService service;

    public DuplicateController(DuplicateService service) {
        this.service = service;
    }

    record DuplicateRequest(@NotBlank String projectId, @NotBlank @Size(max = 200) String title) {}

    @PostMapping("/duplicates")
    public List<DuplicateService.Match> duplicates(@AuthenticationPrincipal User me,
                                                   @Valid @RequestBody DuplicateRequest request) {
        return service.find(request.projectId(), request.title(), me);
    }
}