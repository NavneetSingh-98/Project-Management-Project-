
package com.pm.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pm.model.DashboardPreference;
import com.pm.model.DashboardPreference.WidgetPreference;
import com.pm.model.User;
import com.pm.repo.DashboardPreferenceRepository;

@Service
public class DashboardPreferenceService {

    private final DashboardPreferenceRepository repository;

    public DashboardPreferenceService(
            DashboardPreferenceRepository repository) {
        this.repository = repository;
    }

    private String getCurrentUserId() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "User not authenticated");
        }

        User user = (User) authentication.getPrincipal();
        return user.id;
    }

    private List<WidgetPreference> defaultWidgets() {
        List<WidgetPreference> widgets = new ArrayList<>();

        widgets.add(new WidgetPreference("stats", "Statistics Grid", true));
        widgets.add(new WidgetPreference("overview", "Project Overview", true));
        widgets.add(new WidgetPreference("activity", "Recent Activity", true));
        widgets.add(new WidgetPreference("tasks", "Tasks Summary", true));

        return widgets;
    }

    public DashboardPreference getPreferences() {
        String userId = getCurrentUserId();

        return repository.findByUserId(userId)
                .orElseGet(() -> {
                    DashboardPreference preference =
                            new DashboardPreference();

                    preference.userId = userId;
                    preference.widgets = defaultWidgets();
                    preference.createdAt = Instant.now();
                    preference.updatedAt = Instant.now();

                    return repository.save(preference);
                });
    }

    public DashboardPreference savePreferences(
            List<WidgetPreference> requestedWidgets) {

        if (requestedWidgets == null || requestedWidgets.size() != 4) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Exactly four dashboard widgets are required");
        }

        Set<String> allowedIds = Set.of(
                "stats", "overview", "activity", "tasks");

        Set<String> receivedIds = new HashSet<>();
        List<WidgetPreference> validatedWidgets = new ArrayList<>();

        for (WidgetPreference widget : requestedWidgets) {

            if (widget == null ||
                    !allowedIds.contains(widget.id) ||
                    !receivedIds.add(widget.id)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid or duplicate widget");
            }

            String label;

            switch (widget.id) {
                case "stats":
                    label = "Statistics Grid";
                    break;
                case "overview":
                    label = "Project Overview";
                    break;
                case "activity":
                    label = "Recent Activity";
                    break;
                case "tasks":
                    label = "Tasks Summary";
                    break;
                default:
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid widget");
            }

            validatedWidgets.add(
                    new WidgetPreference(
                            widget.id,
                            label,
                            widget.visible
                    )
            );
        }

        String userId = getCurrentUserId();

        DashboardPreference preference =
                repository.findByUserId(userId)
                        .orElseGet(DashboardPreference::new);

        preference.userId = userId;
        preference.widgets = validatedWidgets;
        preference.updatedAt = Instant.now();

        if (preference.createdAt == null) {
            preference.createdAt = Instant.now();
        }

        return repository.save(preference);
    }

    public DashboardPreference resetPreferences() {
        String userId = getCurrentUserId();

        DashboardPreference preference =
                repository.findByUserId(userId)
                        .orElseGet(DashboardPreference::new);

        preference.userId = userId;
        preference.widgets = defaultWidgets();
        preference.updatedAt = Instant.now();

        if (preference.createdAt == null) {
            preference.createdAt = Instant.now();
        }

        return repository.save(preference);
    }
}
