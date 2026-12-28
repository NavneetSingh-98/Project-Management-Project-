

package com.pm.service;

import com.pm.model.Project;
import com.pm.model.User;
import com.pm.repo.ProjectRepository;
import com.pm.repo.UserRepository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FavoriteProjectService {

    private final ProjectRepository projects;
    private final UserRepository users;
    private final AccessService access;

    public FavoriteProjectService(
            ProjectRepository projects,
            UserRepository users,
            AccessService access
    ) {
        this.projects = projects;
        this.users = users;
        this.access = access;
    }

    /**
     * Get the logged-in user's favorite project IDs.
     */
    public List<String> getFavorites(User me) {

        if (me.favoriteProjectIds == null) {
            me.favoriteProjectIds = new ArrayList<>();
            users.save(me);
        }

        return new ArrayList<>(me.favoriteProjectIds);
    }

    /**
     * Add a project to favorites.
     */
    public void addFavorite(String projectId, User me) {

        Project project = projects.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Project not found"
                ));

        // Verify that the user belongs to this project's workspace.
        access.workspace(project.workspaceId, me);

        if (me.favoriteProjectIds == null) {
            me.favoriteProjectIds = new ArrayList<>();
        }

        // Avoid duplicate favorite IDs.
        if (!me.favoriteProjectIds.contains(projectId)) {
            me.favoriteProjectIds.add(projectId);
            users.save(me);
        }
    }

    /**
     * Remove a project from favorites.
     */
    public void removeFavorite(String projectId, User me) {

        if (me.favoriteProjectIds == null) {
            me.favoriteProjectIds = new ArrayList<>();
            return;
        }

        me.favoriteProjectIds.remove(projectId);
        users.save(me);
    }
}
