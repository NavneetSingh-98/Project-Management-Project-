package com.pm.web;

import com.pm.model.User;
import java.util.List;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Personal task pins: each user sees only their own. */
@RestController
@RequestMapping("/api/pins")
public class PinController {
    private final MongoTemplate mongo;

    public PinController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @GetMapping
    public List<String> list(@AuthenticationPrincipal User me) {
        requireLogin(me);
        return me.pinnedTaskIds;
    }

    @PutMapping("/{taskId}")
    public List<String> pin(@AuthenticationPrincipal User me, @PathVariable String taskId) {
        requireLogin(me);
        if (taskId.length() > 64) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid task id");
        }
        // addToSet changes only this field and never adds the same id twice
        return update(me, new Update().addToSet("pinnedTaskIds", taskId));
    }

    @DeleteMapping("/{taskId}")
    public List<String> unpin(@AuthenticationPrincipal User me, @PathVariable String taskId) {
        requireLogin(me);
        return update(me, new Update().pull("pinnedTaskIds", taskId));
    }

    private List<String> update(User me, Update change) {
        User saved = mongo.findAndModify(
                Query.query(Criteria.where("_id").is(me.id)),
                change,
                FindAndModifyOptions.options().returnNew(true),
                User.class);
        if (saved == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        return saved.pinnedTaskIds;
    }

    private void requireLogin(User me) {
        if (me == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in");
        }
    }
}