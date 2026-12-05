package com.pm.service;

import com.pm.model.Task;
import com.pm.model.TaskStatus;
import com.pm.repo.TaskRepository;
import com.pm.repo.UserRepository;
import java.time.LocalDate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Emails assignees once about tasks that are overdue or due by tomorrow. */
@Component
public class ReminderJob {
    private final TaskRepository tasks;
    private final UserRepository users;
    private final MailService mail;

    public ReminderJob(TaskRepository tasks, UserRepository users, MailService mail) {
        this.tasks = tasks;
        this.users = users;
        this.mail = mail;
    }

    @Scheduled(cron = "${app.reminder-cron}")
    public void sendReminders() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        for (Task task : tasks.findByStatusNotAndReminderSentFalseAndDueDateLessThanEqual(TaskStatus.DONE, tomorrow)) {
            if (task.assigneeId == null) continue;
            users.findById(task.assigneeId).ifPresent(user -> {
                mail.send(user.email, "Task due: " + task.title,
                        "Hi " + user.name + ",\n\n\"" + task.title + "\" is due on " + task.dueDate + ".");
                task.reminderSent = true;
                tasks.save(task);
            });
        }
    }
}
