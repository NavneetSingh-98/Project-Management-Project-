package com.pm.notification;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private final NotificationRepository repo;

    public NotificationService(NotificationRepository repo) {
        this.repo = repo;
    }

    public void send(String userId, String type, String title, String message, String link) {
        repo.save(Notification.create(userId, type, title, message, link));
    }

    public List<Notification> latest(String userId) {
        return repo.findTop30ByUserIdOrderByCreatedAtDesc(userId);
    }

    public void markRead(String id, String userId) {
        repo.findByIdAndUserId(id, userId).ifPresent(n -> repo.save(n.markRead()));
    }

    public void delete(String id, String userId) {
        repo.findByIdAndUserId(id, userId).ifPresent(repo::delete);
    }

    public void deleteAll(String userId) {
        repo.deleteByUserId(userId);
    }

    public void markAllRead(String userId) {
        repo.saveAll(repo.findByUserIdAndReadFalse(userId).stream().map(Notification::markRead).toList());
    }
}