import { differenceInCalendarDays, format } from "date-fns";

export const getDueDate = (task) => task.due_date || task.dueDate;

export const isOverdue = (task) => {
    const due = getDueDate(task);
    return Boolean(due) && task.status !== "DONE" && differenceInCalendarDays(new Date(due), new Date()) < 0;
};

export const getDueLabel = (task) => {
    const due = getDueDate(task);
    if (!due || task.status === "DONE") return null;

    const days = differenceInCalendarDays(new Date(due), new Date());
    if (days < 0) {
        const late = -days;
        return { text: `${late} ${late === 1 ? "day" : "days"} late`, color: "text-red-600 dark:text-red-400 font-medium" };
    }
    const text = days === 0 ? "Due today" : `Due ${format(new Date(due), "MMM d")}`;
    return { text, color: "text-zinc-600 dark:text-zinc-300" };
};