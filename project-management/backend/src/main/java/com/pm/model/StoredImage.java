package com.pm.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("images")
public class StoredImage {
    @Id public String id;
    public String contentType;
    public byte[] data;
}
