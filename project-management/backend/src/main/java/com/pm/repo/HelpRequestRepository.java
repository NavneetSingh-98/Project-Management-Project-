package com.pm.repo;

import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.pm.model.HelpRequest;

public interface HelpRequestRepository
        extends MongoRepository<HelpRequest, String> {

    Optional<HelpRequest> findByIdAndWorkspaceId(
            String id,
            String workspaceId
    );
}