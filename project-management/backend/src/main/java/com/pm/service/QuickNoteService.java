
package com.pm.service;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pm.model.QuickNote;
import com.pm.model.User;
import com.pm.repo.QuickNoteRepository;

@Service
public class QuickNoteService {

    private static final List<String> ALLOWED_COLORS =
            List.of("yellow", "blue", "green", "pink");

    private final QuickNoteRepository repository;

    public QuickNoteService(QuickNoteRepository repository) {
        this.repository = repository;
    }

    // Get all notes belonging to the logged-in user
    public List<QuickNote> getNotes(User me) {
        return repository.findAllByUserIdOrderByPinnedDescUpdatedAtDesc(me.id);
    }

    // Create a new note
    public QuickNote create(User me, String title, String content, String color) {

        validateNote(title, content, color);

        QuickNote note = new QuickNote(
                me.id,
                clean(title),
                clean(content),
                color
        );

        return repository.save(note);
    }

    // Update an existing note
    public QuickNote update(
            String id,
            User me,
            String title,
            String content,
            String color
    ) {
        validateNote(title, content, color);

        QuickNote note = findOwnedNote(id, me);

        note.title = clean(title);
        note.content = clean(content);
        note.color = color;
        note.updatedAt = Instant.now();

        return repository.save(note);
    }

    // Pin or unpin a note
    public QuickNote togglePin(String id, User me) {

        QuickNote note = findOwnedNote(id, me);

        note.pinned = !note.pinned;
        note.updatedAt = Instant.now();

        return repository.save(note);
    }

    // Delete a note
    public void delete(String id, User me) {

        findOwnedNote(id, me);

        repository.deleteByIdAndUserId(id, me.id);
    }

    // Verify that the note belongs to the authenticated user
    private QuickNote findOwnedNote(String id, User me) {

        return repository.findByIdAndUserId(id, me.id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Note not found"
                        )
                );
    }

    // Validate incoming note data
    private void validateNote(String title, String content, String color) {

        if ((title == null || title.isBlank())
                && (content == null || content.isBlank())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title or content is required"
            );
        }

        if (title != null && title.length() > 80) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title cannot exceed 80 characters"
            );
        }

        if (content != null && content.length() > 2000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Content cannot exceed 2000 characters"
            );
        }

        if (color == null || !ALLOWED_COLORS.contains(color)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid note color"
            );
        }
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
