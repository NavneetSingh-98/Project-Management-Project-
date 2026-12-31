
package com.pm.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("messages")
public class Message {

    @Id
    public String id;

    @Indexed
    public String conversationId;

    public String senderId;

    public String text;

    public Instant createdAt = Instant.now();

    public Message() {}
}
