
package com.pm.repo;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.pm.model.Message;

public interface MessageRepository
        extends MongoRepository<Message, String> {

    List<Message> findTop100ByConversationIdOrderByCreatedAtDesc(
            String conversationId
    );

    long countByConversationId(String conversationId);
}
