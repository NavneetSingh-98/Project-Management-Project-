import { useState } from "react";
import { useDispatch } from "react-redux";
import { addDays, format } from "date-fns";
import toast from "react-hot-toast";
import { api, runAction } from "../api";

export default function AiTaskGenerator({ projectId }) {
    const dispatch = useDispatch();
    const [goal, setGoal] = useState("");
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [addingIndex, setAddingIndex] = useState(null);
    const [dueDate, setDueDate] = useState(format(addDays(new Date(), 7), "yyyy-MM-dd"));

    const generate = async () => {
        setLoading(true);
        try {
            const result = await api("/ai/tasks", { method: "POST", body: { goal } });
            setTasks(result);
        } catch (error) {
            toast.error(error.message || "Generation failed");
        } finally {
            setLoading(false);
        }
    };

    const addTask = async (task, index) => {
        if (!dueDate) return toast.error("Choose a due date");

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
        const ok = await runAction(dispatch, () => api(`/projects/${projectId}/tasks`, { method: "POST", body }), "Task added");
        if (ok) setTasks((prev) => prev.map((t, i) => (i === index ? { ...t, added: true } : t)));
        setAddingIndex(null);
    };

    return (
        <div className="space-y-3">
            <div className="flex gap-2">
                <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. Build a login system" className="flex-1 px-3 py-2 text-sm rounded border border-zinc-300 dark:border-zinc-700 bg-transparent" />
                <button type="button" onClick={generate} disabled={loading || addingIndex !== null || !goal.trim()} className="px-4 py-2 text-sm rounded bg-blue-600 text-white disabled:opacity-60">
                    {loading ? "Generating..." : "Generate"}
                </button>
            </div>

            {tasks.length > 0 && (
                <label className="flex items-center gap-2 text-sm">
                    Due date for added tasks
                    <input type="date" value={dueDate} min={format(new Date(), "yyyy-MM-dd")} onChange={(e) => setDueDate(e.target.value)} className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent dark:[color-scheme:dark]" />
                </label>
            )}

            {tasks.map((task, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded border border-zinc-200 dark:border-zinc-800 p-3 text-sm">
                    <div>
                        <p className="font-medium">{task.title}</p>
                        <p className="text-zinc-500">{task.description}</p>
                        <p className="text-xs mt-1">{task.type} · {task.priority}</p>
                    </div>
                    <button type="button" onClick={() => addTask(task, i)} disabled={task.added || loading || addingIndex !== null} className="shrink-0 px-3 py-1 rounded bg-emerald-600 text-white disabled:opacity-60">
                        {task.added ? "Added" : addingIndex === i ? "Adding..." : "Add"}
                    </button>
                </div>
            ))}
        </div>
    );
}