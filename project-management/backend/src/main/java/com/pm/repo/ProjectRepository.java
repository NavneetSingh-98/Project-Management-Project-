
package com.pm.repo;

import com.pm.model.Project;
import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProjectRepository extends MongoRepository<Project, String> {

    List<Project> findByWorkspaceId(String workspaceId);
}
