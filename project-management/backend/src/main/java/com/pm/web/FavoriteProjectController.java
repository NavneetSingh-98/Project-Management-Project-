
package com.pm.web;

import com.pm.model.User;
import com.pm.service.FavoriteProjectService;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class FavoriteProjectController {

    private final FavoriteProjectService favoriteService;

    public FavoriteProjectController(
            FavoriteProjectService favoriteService
    ) {
        this.favoriteService = favoriteService;
    }

    /**
     * GET /api/projects/favorites
     */
    @GetMapping("/favorites")
    public List<String> getFavorites(
            @AuthenticationPrincipal User me
    ) {
        return favoriteService.getFavorites(me);
    }

    /**
     * POST /api/projects/{id}/favorite
     */
    @PostMapping("/{id}/favorite")
    public void addFavorite(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        favoriteService.addFavorite(id, me);
    }

    /**
     * DELETE /api/projects/{id}/favorite
     */
    @DeleteMapping("/{id}/favorite")
    public void removeFavorite(
            @AuthenticationPrincipal User me,
            @PathVariable String id
    ) {
        favoriteService.removeFavorite(id, me);
    }
}
