package com.pm.repo;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.pm.model.SolutionKnowledge;

public interface SolutionKnowledgeRepository
        extends MongoRepository<SolutionKnowledge, String> {

    List<SolutionKnowledge> findByWorkspaceIdOrderByCreatedAtDesc(
            String workspaceId
    );

    long countByWorkspaceIdAndSolvedByUserId(
            String workspaceId,
            String userId
    );
}
