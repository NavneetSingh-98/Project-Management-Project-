
package com.pm.model;

import java.time.Instant;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("dashboard_preferences")
public class DashboardPreference {

    @Id
    public String id;

    @Indexed(unique = true)
    public String userId;

    public List<WidgetPreference> widgets;

    public Instant createdAt = Instant.now();

    public Instant updatedAt = Instant.now();

    public static class WidgetPreference {

        public String id;
        public String label;
        public boolean visible;

        public WidgetPreference() {
        }

        public WidgetPreference(String id, String label, boolean visible) {
            this.id = id;
            this.label = label;
            this.visible = visible;
        }
    }
}
