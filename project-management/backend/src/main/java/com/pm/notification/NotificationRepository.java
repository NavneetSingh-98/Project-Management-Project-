package com.pm.notification;

import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends MongoRepository<Notification, String> {

    List<Notification> findTop30ByUserIdOrderByCreatedAtDesc(String userId);

    List<Notification> findByUserIdAndReadFalse(String userId);

    void deleteByUserId(String userId);

    // checks the owner too, so nobody can touch another user's notification
    Optional<Notification> findByIdAndUserId(String id, String userId);
}