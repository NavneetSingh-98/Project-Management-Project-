package com.pm.service;

import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

import com.pm.model.Milestone;
import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.repo.MilestoneRepository;
import com.pm.repo.TaskRepository;

@Service
public class MilestoneProgressService {

    private final MilestoneRepository milestones;
    private final TaskRepository tasks;

    public MilestoneProgressService(MilestoneRepository milestones, TaskRepository tasks) {
        this.milestones = milestones;
        this.tasks = tasks;
    }

    /** Completes or reopens a milestone based on its linked tasks. */
    public void sync(String milestoneId) {
        if (milestoneId == null || milestoneId.isBlank()) return;

        Milestone milestone = milestones.findById(milestoneId).orElse(null);
        if (milestone == null) return;

        List<Task> linked = tasks.findByMilestoneId(milestoneId);
        if (linked.isEmpty()) return; // no tasks: the user controls it by hand

        boolean allDone = linked.stream().allMatch(t -> t.status == TaskStatus.DONE);
        if (milestone.completed == allDone) return; // nothing changed

        milestone.completed = allDone;
        milestone.completedAt = allDone ? Instant.now() : null;
        milestone.updatedAt = Instant.now();
        milestones.save(milestone);
    }
}