
package com.pm.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.pm.model.Conversation;

public interface ConversationRepository
        extends MongoRepository<Conversation, String> {

    List<Conversation> findByParticipantIdsContainingOrderByUpdatedAtDesc(
            String userId
    );

    Optional<Conversation> findByIdAndParticipantIdsContaining(
            String id,
            String userId
    );

    Optional<Conversation> findByWorkspaceIdAndParticipantKey(
            String workspaceId,
            String participantKey
    );
}
