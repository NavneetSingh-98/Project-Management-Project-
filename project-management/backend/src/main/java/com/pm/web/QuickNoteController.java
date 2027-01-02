
package com.pm.web;

import java.time.Instant;
import java.util.List;

import com.pm.model.QuickNote;
import com.pm.model.User;
import com.pm.service.QuickNoteService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quick-notes")
public class QuickNoteController {

    private final QuickNoteService service;

    public QuickNoteController(QuickNoteService service) {
        this.service = service;
    }

    // Request body
    public record NoteBody(
            @Size(max = 80) String title,
            @Size(max = 2000) String content,
            @NotBlank
            @Pattern(regexp = "yellow|blue|green|pink")
            String color
    ) {}

    // Response body
    public record NoteResponse(
            String id,
            String title,
            String content,
            String color,
            boolean pinned,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static NoteResponse from(QuickNote note) {
            return new NoteResponse(
                    note.id,
                    note.title,
                    note.content,
                    note.color,
                    note.pinned,
                    note.createdAt,
                    note.updatedAt
            );
        }
    }

    // GET: Fetch all notes
    @GetMapping
    public List<NoteResponse> getNotes(
            @AuthenticationPrincipal User me
    ) {
        return service.getNotes(me)
                .stream()
                .map(NoteResponse::from)
                .toList();
    }

    // POST: Create a note
    @PostMapping
    public NoteResponse create(
            @AuthenticationPrincipal User me,
            @Valid @RequestBody NoteBody body
    ) {
        QuickNote note = service.create(
                me,
                body.title(),
                body.content(),
                body.color()
        );

        return NoteResponse.from(note);
    }

    // PUT: Update a note
    @PutMapping("/{id}")
    public NoteResponse update(
            @AuthenticationPrincipal User me,
            @PathVariable String id,
            @Valid @RequestBody NoteBody body
    ) {
        QuickNote note = service.update(
                id,
                me,
                body.title(),
                body.content(),
                body.color()
        );

        return NoteResponse.from(note);
    }

    // PATCH: Pin or unpin a note
    @PatchMapping("/{id}/pin")
    public NoteResponse togglePin(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        return NoteResponse.from(
                service.togglePin(id, me)
        );
    }

    // DELETE: Delete a note
    @DeleteMapping("/{id}")
    public void delete(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        service.delete(id, me);
    }
}
