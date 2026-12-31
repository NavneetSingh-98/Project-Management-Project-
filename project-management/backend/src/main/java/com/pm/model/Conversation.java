
package com.pm.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("conversations")
@CompoundIndex(
    name = "workspace_participants_unique",
    def = "{'workspaceId': 1, 'participantKey': 1}",
    unique = true
)
public class Conversation {

    @Id
    public String id;

    public String workspaceId;

    public List<String> participantIds = new ArrayList<>();

    // Sorted participant IDs joined into a stable unique key.
    public String participantKey;

    public String createdBy;

    public String lastMessage = "";

    public Instant lastMessageAt = Instant.now();

    public Instant createdAt = Instant.now();

    public Instant updatedAt = Instant.now();

    // User ID -> unread message count.
    public Map<String, Integer> unreadCounts = new HashMap<>();

    public Conversation() {}
}
