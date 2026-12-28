
package com.pm.service;

import com.pm.model.Milestone;
import com.pm.model.Project;
import com.pm.model.User;
import com.pm.repo.MilestoneRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class MilestoneService {

    private final MilestoneRepository milestones;
    private final AccessService access;

    public MilestoneService(
            MilestoneRepository milestones,
            AccessService access
    ) {
        this.milestones = milestones;
        this.access = access;
    }

    public record Details(
            String title,
            String description,
            java.time.LocalDate dueDate,
            boolean completed
    ) {}

    public List<Milestone> getAll(String projectId, User me) {
        Project project = access.joinedProject(projectId, me);

        return milestones.findByProjectIdOrderByDueDateAsc(project.id);
    }

    public Milestone create(String projectId, User me, Details details) {
        Project project = access.joinedProject(projectId, me);

        validateDetails(project, details);

        Milestone milestone = new Milestone();
        milestone.projectId = project.id;
        milestone.workspaceId = project.workspaceId;

        apply(milestone, details);

        return milestones.save(milestone);
    }

    public Milestone update(String milestoneId, User me, Details details) {
        Milestone milestone = findAccessible(milestoneId, me);

        Project project = access.joinedProject(milestone.projectId, me);

        validateDetails(project, details);
        apply(milestone, details);

        milestone.updatedAt = Instant.now();

        return milestones.save(milestone);
    }

    public void delete(String milestoneId, User me) {
        Milestone milestone = findAccessible(milestoneId, me);

        // Verify that the user still has access to this project.
        access.joinedProject(milestone.projectId, me);

        milestones.delete(milestone);
    }

    private Milestone findAccessible(String milestoneId, User me) {
        Milestone milestone = milestones.findById(milestoneId)
                .orElseThrow(() -> ApiException.notFound("Milestone"));

        // Verify project membership before returning the milestone.
        access.joinedProject(milestone.projectId, me);

        return milestone;
    }

    private void validateDetails(Project project, Details details) {
        if (details == null) {
            throw ApiException.badRequest("Milestone details are required");
        }

        if (details.title() == null || details.title().isBlank()) {
            throw ApiException.badRequest("Milestone title is required");
        }

        if (details.title().trim().length() > 120) {
            throw ApiException.badRequest("Milestone title cannot exceed 120 characters");
        }

        if (details.description() != null && details.description().length() > 2000) {
            throw ApiException.badRequest("Milestone description cannot exceed 2000 characters");
        }

        if (details.dueDate() == null) {
            throw ApiException.badRequest("Milestone due date is required");
        }

        if (project.startDate != null && details.dueDate().isBefore(project.startDate)) {
            throw ApiException.badRequest("Milestone date cannot be before project start date");
        }

        if (project.endDate != null && details.dueDate().isAfter(project.endDate)) {
            throw ApiException.badRequest("Milestone date cannot be after project end date");
        }
    }

    private void apply(Milestone milestone, Details details) {
        milestone.title = details.title().trim();
        milestone.description = details.description();
        milestone.dueDate = details.dueDate();
        milestone.completed = details.completed();

        milestone.completedAt = details.completed()
                ? (milestone.completedAt == null ? Instant.now() : milestone.completedAt)
                : null;

        milestone.updatedAt = Instant.now();
    }
}
