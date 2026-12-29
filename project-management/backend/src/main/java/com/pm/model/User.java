package com.pm.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("users")
public class User {

    @Id
    public String id;

    public String name;

    @Indexed(unique = true)
    public String email;

    public String passwordHash;

    public String image = "";

    /**
     * Project IDs personally marked as favorites by this user.
     */
    public List<String> favoriteProjectIds = new ArrayList<>();

    /**
     * Task IDs pinned by this user.
     */
    public List<String> pinnedTaskIds = new ArrayList<>();

    /**
     * Raised on logout and password reset,
     * which makes older tokens invalid.
     */
    public int tokenVersion;

    public String resetTokenHash;

    public Instant resetExpiresAt;

    public Instant createdAt = Instant.now();
}