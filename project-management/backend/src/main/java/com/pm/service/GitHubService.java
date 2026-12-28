package com.pm.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.model.User;
import com.pm.notification.NotificationService;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.data.annotation.Id;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GitHubService {
    private static final Pattern MENTION = Pattern.compile("(?i)\\bTASK-([a-z0-9]{6})\\b");
    private static final Pattern CLOSING =
            Pattern.compile("(?i)\\b(?:fix|fixes|fixed|close|closes|closed)\\s+TASK-([a-z0-9]{6})\\b");

    @Document("github_configs")
    public record Config(@Id String projectId, String secret) {}

    @Document("commit_links")
    public record CommitLink(@Id String id, String taskId, String sha, String message,
                             String author, String url, boolean closed, Instant createdAt) {}

    private final MongoTemplate mongo;
    private final AccessService access;
    private final NotificationService notifications;
    private final ObjectMapper mapper = new ObjectMapper();

    public GitHubService(MongoTemplate mongo, AccessService access, NotificationService notifications) {
        this.mongo = mongo;
        this.access = access;
        this.notifications = notifications;
    }

    public Config config(String projectId, User me) {
        access.managedProject(projectId, me);
        return mongo.findById(projectId, Config.class);
    }

    public Config connect(String projectId, User me) {
        Config existing = config(projectId, me);
        if (existing != null) return existing;

        byte[] random = new byte[24];
        new SecureRandom().nextBytes(random);
        return mongo.save(new Config(projectId, HexFormat.of().formatHex(random)));
    }

    public List<CommitLink> commits(String taskId, User me) {
        access.project(access.task(taskId).projectId, me);
        Query query = Query.query(Criteria.where("taskId").is(taskId))
                .with(Sort.by(Sort.Direction.DESC, "createdAt"));
        return mongo.find(query, CommitLink.class);
    }

    /** Called by GitHub. There is no logged-in user, so the signature is the check. */
    public void handle(String projectId, String event, String signature, byte[] body) {
        Config config = mongo.findById(projectId, Config.class);
        if (config == null || !valid(config.secret(), body, signature)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid signature");
        }
        if (!"push".equals(event)) return; // for example GitHub's first "ping"

        JsonNode payload;
        try {
            payload = mapper.readTree(body);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid JSON");
        }

        boolean mainBranch = payload.path("ref").asText()
                .equals("refs/heads/" + payload.path("repository").path("default_branch").asText());
        List<Task> tasks = mongo.find(Query.query(Criteria.where("projectId").is(projectId)), Task.class);

        for (JsonNode commit : payload.path("commits")) {
            String message = commit.path("message").asText();
            Set<String> closing = codes(CLOSING, message);

            for (String code : codes(MENTION, message)) {
                List<Task> matches = tasks.stream()
                        .filter(t -> t.id.toUpperCase().endsWith(code))
                        .toList();
                if (matches.size() == 1) {
                    link(matches.get(0), commit, mainBranch && closing.contains(code));
                }
            }
        }
    }

    private void link(Task task, JsonNode commit, boolean close) {
        String sha = commit.path("id").asText();
        String id = task.id + ":" + sha;
        CommitLink old = mongo.findById(id, CommitLink.class);
        boolean alreadyClosed = old != null && old.closed();

        if (close && !alreadyClosed && task.status != TaskStatus.DONE) {
            task.status = TaskStatus.DONE;
            task.updatedAt = Instant.now();
            mongo.save(task);
            if (task.assigneeId != null) {
                notifications.send(task.assigneeId, "TASK_COMPLETED", "Task completed from GitHub",
                        task.title + " was marked done by a commit",
                        "/taskDetails?projectId=" + task.projectId + "&taskId=" + task.id);
            }
        }

        mongo.save(new CommitLink(id, task.id, sha,
                commit.path("message").asText().lines().findFirst().orElse(""),
                commit.path("author").path("name").asText(), commit.path("url").asText(),
                alreadyClosed || close, old != null ? old.createdAt() : Instant.now()));
    }

    private Set<String> codes(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.results().map(r -> r.group(1).toUpperCase()).collect(Collectors.toSet());
    }

    private boolean valid(String secret, byte[] body, String signature) {
        if (signature == null) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}