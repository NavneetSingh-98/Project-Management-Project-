package com.pm.repo;

import com.pm.model.Appreciation;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AppreciationRepository
        extends MongoRepository<Appreciation, String> {

    List<Appreciation> findByWorkspaceIdOrderByCreatedAtDesc(
            String workspaceId
    );
}