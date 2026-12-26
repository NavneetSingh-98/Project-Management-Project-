package com.pm.web;

import com.mongodb.client.gridfs.model.GridFSFile;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.core.env.Environment;
import org.springframework.core.io.Resource;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks/{taskId}/attachments")
public class AttachmentController {

    private static final long MAX_BYTES = 5 * 1024 * 1024;

    private final GridFsTemplate gridFs;
    private final Environment env;

    public AttachmentController(GridFsTemplate gridFs, Environment env) {
        this.gridFs = gridFs;
        this.env = env;
    }

    @GetMapping
    public List<Map<String, Object>> list(@PathVariable String taskId,
                                          @RequestHeader("Authorization") String auth) {
        checkAccess(taskId, auth);
        return gridFs.find(Query.query(Criteria.where("metadata.taskId").is(taskId)))
                .map(this::toJson)
                .into(new ArrayList<>());
    }

    @PostMapping
    public void upload(@PathVariable String taskId,
                       @RequestHeader("Authorization") String auth,
                       @RequestParam("file") MultipartFile file) throws IOException {
        checkAccess(taskId, auth);
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File must be between 1 byte and 5 MB");
        }
        String name = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename();
        try (InputStream in = file.getInputStream()) {
            gridFs.store(in, name, file.getContentType(), new Document("taskId", taskId));
        }
    }

    @GetMapping("/{fileId}")
    public ResponseEntity<Resource> download(@PathVariable String taskId,
                                             @PathVariable String fileId,
                                             @RequestHeader("Authorization") String auth) {
        checkAccess(taskId, auth);
        GridFSFile file = gridFs.findOne(one(taskId, fileId));
        if (file == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found");
        }
        String disposition = ContentDisposition.attachment()
                .filename(file.getFilename(), StandardCharsets.UTF_8)
                .build()
                .toString();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(file.getLength())
                .body(gridFs.getResource(file));
    }

    @DeleteMapping("/{fileId}")
    public void delete(@PathVariable String taskId,
                       @PathVariable String fileId,
                       @RequestHeader("Authorization") String auth) {
        checkAccess(taskId, auth);
        gridFs.delete(one(taskId, fileId));
    }

    // Reuses your comments permission check: if this user cannot read
    // the task's comments, they cannot touch its files either.
    private void checkAccess(String taskId, String auth) {
        try {
            RestClient.create("http://localhost:" + env.getProperty("local.server.port"))
                    .get()
                    .uri("/api/tasks/{id}/comments", taskId)
                    .header(HttpHeaders.AUTHORIZATION, auth)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException e) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access this task");
        }
    }

    // A file must match both its id and its task
    private Query one(String taskId, String fileId) {
        if (!ObjectId.isValid(fileId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found");
        }
        return Query.query(Criteria.where("_id").is(new ObjectId(fileId))
                .and("metadata.taskId").is(taskId));
    }

    private Map<String, Object> toJson(GridFSFile file) {
        return Map.of(
                "id", file.getObjectId().toHexString(),
                "name", file.getFilename(),
                "size", file.getLength());
    }
}