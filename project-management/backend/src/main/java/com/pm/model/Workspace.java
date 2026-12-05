package com.pm.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("workspaces")
public class Workspace {
    @Id public String id;
    public String name;
    @Indexed(unique = true) public String slug;
    public String description;
    public String imageId;
    public String ownerId;
    public List<Member> members = new ArrayList<>();
    public List<Invite> invites = new ArrayList<>();
    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();

    public static class Member {
        public String userId;
        public Role role;

        public Member() {}

        public Member(String userId, Role role) {
            this.userId = userId;
            this.role = role;
        }
    }

    public static class Invite {
        public String email;
        public Role role;
        public String tokenHash;
        public Instant expiresAt;
    }
}
