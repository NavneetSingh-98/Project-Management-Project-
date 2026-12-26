
import { useState } from "react";
import { useDispatch } from "react-redux";
import { addDays, format } from "date-fns";
import { Sparkles, Plus, Check, CalendarDays } from "lucide-react";
import toast from "react-hot-toast";
import { api, runAction } from "../api";

export default function AiTaskGenerator({ projectId }) {
    const dispatch = useDispatch();

    const [goal, setGoal] = useState("");
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [addingIndex, setAddingIndex] = useState(null);

    const [dueDate, setDueDate] = useState(
        format(addDays(new Date(), 7), "yyyy-MM-dd")
    );

    const generate = async () => {
        if (!goal.trim()) {
            return toast.error("Please enter your project goal");
        }

        setLoading(true);

        try {
            const result = await api("/ai/tasks", {
                method: "POST",
                body: { goal },
            });

            setTasks(result);
        } catch (error) {
            toast.error(error.message || "Generation failed");
        } finally {
            setLoading(false);
        }
    };

    const addTask = async (task, index) => {
        if (!dueDate) {
            return toast.error("Choose a due date");
        }

        setAddingIndex(index);

        const body = {
            title: task.title,
            description: task.description,
            type: task.type,
            priority: task.priority,
            status: "TODO",
            assigneeId: "",
            due_date: dueDate,
        };

        try {
            const ok = await runAction(
                dispatch,
                () =>
                    api(`/projects/${projectId}/tasks`, {
                        method: "POST",
                        body,
                    }),
                "Task added"
            );

            if (ok) {
                setTasks((prev) =>
                    prev.map((t, i) =>
                        i === index ? { ...t, added: true } : t
                    )
                );
            }
        } finally {
            setAddingIndex(null);
        }
    };

    return (
        <div className="w-full min-w-0 space-y-5">

            {/* Generator Input */}
            <div className="flex flex-col sm:flex-row gap-3 w-full">

                <div className="relative flex-1 min-w-0">
                    <Sparkles
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                    />

                    <input
                        type="text"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !loading && goal.trim()) {
                                generate();
                            }
                        }}
                        placeholder="e.g. Build a login system"
                        className="w-full min-w-0 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                </div>

                <button
                    type="button"
                    onClick={generate}
                    disabled={loading || addingIndex !== null || !goal.trim()}
                    className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Sparkles size={16} />

                    {loading ? "Generating..." : "Generate Tasks"}
                </button>
            </div>

            {/* Due Date */}
            {tasks.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 sm:p-4">

                    <div className="flex items-center gap-2 text-sm font-medium">
                        <CalendarDays size={18} className="text-blue-500" />
                        <span>Due date for added tasks</span>
                    </div>

                    <input
                        type="date"
                        value={dueDate}
                        min={format(new Date(), "yyyy-MM-dd")}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full sm:w-auto rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-blue-500 dark:[color-scheme:dark]"
                    />
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    <p className="text-sm text-zinc-500">
                        AI is generating your tasks...
                    </p>
                </div>
            )}

            {/* Generated Tasks */}
            <div className="space-y-3">

                {tasks.map((task, i) => (
                    <div
                        key={i}
                        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 transition hover:border-blue-300 dark:hover:border-zinc-600"
                    >
                        {/* Task Information */}
                        <div className="flex-1 min-w-0 space-y-2">

                            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 break-words">
                                {task.title}
                            </h3>

                            <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400 break-words whitespace-pre-wrap">
                                {task.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-2 pt-1">

                                <span className="rounded-md bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                                    {task.type}
                                </span>

                                <span className="rounded-md bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                                    {task.priority}
                                </span>

                            </div>
                        </div>

                        {/* Add Button */}
                        <button
                            type="button"
                            onClick={() => addTask(task, i)}
                            disabled={
                                task.added ||
                                loading ||
                                addingIndex !== null
                            }
                            className={`w-full sm:w-auto sm:min-w-[110px] shrink-0 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                task.added
                                    ? "bg-emerald-600"
                                    : "bg-emerald-600 hover:bg-emerald-700"
                            }`}
                        >
                            {task.added ? (
                                <>
                                    <Check size={16} />
                                    Added
                                </>
                            ) : addingIndex === i ? (
                                "Adding..."
                            ) : (
                                <>
                                    <Plus size={16} />
                                    Add Task
                                </>
                            )}
                        </button>
                    </div>
                ))}

            </div>

            {/* Empty State */}
            {!loading && tasks.length === 0 && (
                <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 sm:p-8 text-center">
                    <Sparkles
                        size={28}
                        className="mx-auto mb-3 text-blue-500"
                    />

                    <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        Generate tasks with AI
                    </h3>

                    <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                        Describe your project goal and AI will suggest tasks
                        for your project.
                    </p>
                </div>
            )}
        </div>
    );
}
