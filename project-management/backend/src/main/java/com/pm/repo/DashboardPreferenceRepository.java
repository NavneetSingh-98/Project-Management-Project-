
package com.pm.repo;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.pm.model.DashboardPreference;

public interface DashboardPreferenceRepository
        extends MongoRepository<DashboardPreference, String> {

    Optional<DashboardPreference> findByUserId(String userId);
}
