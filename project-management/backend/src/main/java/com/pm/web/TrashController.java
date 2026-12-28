package com.pm.web;

import com.pm.model.User;
import com.pm.service.TrashService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks/trash")
public class TrashController {
    private final TrashService service;

    public TrashController(TrashService service) {
        this.service = service;
    }

    record TrashBody(@NotEmpty @Size(max = 100) List<String> ids) {}

    @PostMapping
    public Map<String, String> delete(@AuthenticationPrincipal User me, @Valid @RequestBody TrashBody body) {
        return Map.of("batchId", service.delete(body.ids(), me));
    }

    @PostMapping("/{batchId}/restore")
    public void restore(@AuthenticationPrincipal User me, @PathVariable String batchId) {
        service.restore(batchId, me);
    }
}