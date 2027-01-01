import { useCallback, useEffect, useState } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { History, Pencil, PlusCircle, Trash2 } from "lucide-react";
import { api } from "../api";

// Set to true to preview the design without the backend
const USE_SAMPLE = false;

const SAMPLE = [
    {
        id: "1",
        type: "TASK_CREATED",
        userName: "Navneet",
        message: 'created task "Login page"',
        createdAt: new Date().toISOString(),
    },
    {
        id: "2",
        type: "TASK_UPDATED",
        userName: "Navneet",
        message: 'moved "Login page" to In Progress',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
        id: "3",
        type: "TASK_DELETED",
        userName: "Navneet",
        message: 'deleted task "Old design"',
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
];

const STYLES = {
    CREATED: {
        icon: PlusCircle,
        color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
    },
    UPDATED: {
        icon: Pencil,
        color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
    },
    DELETED: {
        icon: Trash2,
        color: "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
    },
};

const getStyle = (type = "") =>
    STYLES[type.split("_").pop()] || STYLES.UPDATED;

const getDayLabel = (date) => {
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "dd MMM yyyy");
};

export default function ActivityLog({ projectId }) {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            const data = USE_SAMPLE
                ? SAMPLE
                : await api(`/projects/${projectId}/activity`);

            setLogs(data);
            setError("");
        } catch (err) {
            setError(err.message || "Unable to load activity.");
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        load();
        window.addEventListener("data-changed", load);
        return () => window.removeEventListener("data-changed", load);
    }, [load]);

    // Group the entries by day
    const groups = logs.reduce((result, log) => {
        const day = getDayLabel(new Date(log.createdAt));
        (result[day] ||= []).push(log);
        return result;
    }, {});

    return (
        <div className="w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center gap-2">
                <History className="size-5 text-violet-600 dark:text-violet-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Activity Log
                </h2>
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="h-12 animate-pulse rounded-lg bg-gray-100 dark:bg-zinc-800"
                        />
                    ))}
                </div>
            ) : error ? (
                <p className="text-sm text-rose-600">{error}</p>
            ) : logs.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500 dark:text-zinc-400">
                    No activity yet.
                </p>
            ) : (
                Object.entries(groups).map(([day, items]) => (
                    <div key={day} className="mb-4 last:mb-0">
                        <p className="mb-2 text-xs font-medium text-gray-500 dark:text-zinc-500">
                            {day}
                        </p>

                        <ul className="space-y-3">
                            {items.map((log) => {
                                const { icon: Icon, color } = getStyle(log.type);

                                return (
                                    <li key={log.id} className="flex items-start gap-3">
                                        <span className={`shrink-0 rounded-lg p-2 ${color}`}>
                                            <Icon className="size-4" />
                                        </span>

                                        <div className="min-w-0">
                                            <p className="break-words text-sm text-gray-700 dark:text-zinc-300">
                                                <span className="font-semibold text-gray-900 dark:text-white">
                                                    {log.userName || "Someone"}
                                                </span>{" "}
                                                {log.message}
                                            </p>
                                            <p className="text-xs text-gray-400 dark:text-zinc-500">
                                                {format(new Date(log.createdAt), "hh:mm a")}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))
            )}
        </div>
    );
}