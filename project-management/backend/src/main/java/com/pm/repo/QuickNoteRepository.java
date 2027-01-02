
package com.pm.repo;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.pm.model.QuickNote;

public interface QuickNoteRepository extends MongoRepository<QuickNote, String> {

    List<QuickNote> findAllByUserIdOrderByPinnedDescUpdatedAtDesc(String userId);

    java.util.Optional<QuickNote> findByIdAndUserId(String id, String userId);

    void deleteByIdAndUserId(String id, String userId);
}
