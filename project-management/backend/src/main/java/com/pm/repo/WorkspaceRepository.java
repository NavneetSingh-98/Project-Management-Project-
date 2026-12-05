package com.pm.repo;

import com.pm.model.Workspace;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface WorkspaceRepository extends MongoRepository<Workspace, String> {
    List<Workspace> findByMembersUserId(String userId);
    Optional<Workspace> findByInvitesTokenHash(String tokenHash);
}
