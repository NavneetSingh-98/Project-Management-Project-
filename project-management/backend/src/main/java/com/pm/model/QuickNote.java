
package com.pm.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("quick_notes")
public class QuickNote {

    @Id
    public String id;

    public String userId;

    public String title;

    public String content;

    public String color = "yellow";

    public boolean pinned = false;

    public Instant createdAt = Instant.now();

    public Instant updatedAt = Instant.now();

    public QuickNote() {
    }

    public QuickNote(String userId, String title, String content, String color) {
        this.userId = userId;
        this.title = title;
        this.content = content;
        this.color = color;
        this.pinned = false;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }
}
