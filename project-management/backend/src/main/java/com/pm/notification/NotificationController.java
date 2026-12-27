package com.pm.notification;

import com.pm.model.User;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Notification> list(@AuthenticationPrincipal User me) {
        return service.latest(me.id);
    }

    @DeleteMapping("/{id}")
    public void delete(@AuthenticationPrincipal User me, @PathVariable String id) {
        service.delete(id, me.id);
    }

    @DeleteMapping
    public void deleteAll(@AuthenticationPrincipal User me) {
        service.deleteAll(me.id);
    }

    @PatchMapping("/{id}/read")
    public void markRead(@AuthenticationPrincipal User me, @PathVariable String id) {
        service.markRead(id, me.id);
    }

    @PatchMapping("/read-all")
    public void markAllRead(@AuthenticationPrincipal User me) {
        service.markAllRead(me.id);
    }
}