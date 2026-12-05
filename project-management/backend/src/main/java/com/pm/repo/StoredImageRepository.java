package com.pm.repo;

import com.pm.model.StoredImage;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface StoredImageRepository extends MongoRepository<StoredImage, String> {
}
