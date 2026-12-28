
package com.pm.web;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.pm.model.DashboardPreference;
import com.pm.model.DashboardPreference.WidgetPreference;
import com.pm.service.DashboardPreferenceService;

@RestController
@RequestMapping("/api/dashboard/preferences")
public class DashboardPreferenceController {

    private final DashboardPreferenceService service;

    public DashboardPreferenceController(
            DashboardPreferenceService service) {
        this.service = service;
    }

    public static class PreferenceRequest {
        public List<WidgetPreference> widgets;
    }

    @GetMapping
    public DashboardPreference getPreferences() {
        return service.getPreferences();
    }

    @PutMapping
    public DashboardPreference savePreferences(
            @RequestBody PreferenceRequest request) {

        return service.savePreferences(request.widgets);
    }

    @PostMapping("/reset")
    public DashboardPreference resetPreferences() {
        return service.resetPreferences();
    }
}
