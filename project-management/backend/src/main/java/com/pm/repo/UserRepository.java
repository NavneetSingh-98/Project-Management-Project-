package com.pm.repo;

import com.pm.model.User;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByEmail(String email);
    Optional<User> findByResetTokenHash(String resetTokenHash);
    boolean existsByEmail(String email);
}
