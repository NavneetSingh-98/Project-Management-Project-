
import { useState } from "react";
import { useSelector } from "react-redux";
import { Pin } from "lucide-react";
import { usePinnedTasks } from "./usePinnedTasks";
import { getDueDate, getDueLabel, isOverdue } from "./dueLabel";
import ImStuckButton from "../components/ImStuckButton";

const statusColors = {
    TODO: "bg-zinc-200 text-zinc-800 dark:bg-zinc-600 dark:text-zinc-100",
    IN_PROGRESS: "bg-amber-200 text-amber-800 dark:bg-amber-500 dark:text-amber-950",
    DONE: "bg-emerald-200 text-emerald-800 dark:bg-emerald-500 dark:text-emerald-950",
};

const ITEM_LIMIT = 5;

const TasksCard = ({ currentUserId }) => {
    const { currentWorkspace } = useSelector((state) => state.workspace);
    const [activeTab, setActiveTab] = useState("mine");
    const [showAll, setShowAll] = useState(false);
    const { isPinned, togglePin } = usePinnedTasks();

    const allTasks =
        currentWorkspace?.projects?.flatMap(
            (project) => project.tasks || []
        ) || [];

    const tabs = [
        {
            id: "mine",
            label: "My Tasks",
            empty: "No open tasks assigned to you",
            tasks: allTasks.filter(
                (t) =>
                    t.status !== "DONE" &&
                    currentUserId &&
                    (t.assigneeId || t.assignee?.id) === currentUserId
            ),
        },
        {
            id: "overdue",
            label: "Overdue",
            empty: "Nothing is overdue",
            tasks: allTasks.filter(isOverdue),
        },
        {
            id: "progress",
            label: "In Progress",
            empty: "Nothing in progress",
            tasks: allTasks.filter(
                (t) => t.status === "IN_PROGRESS"
            ),
        },
    ];

    const current = tabs.find((tab) => tab.id === activeTab);

    const time = (task) =>
        getDueDate(task)
            ? new Date(getDueDate(task)).getTime()
            : Number.MAX_SAFE_INTEGER;

    const sorted = [...current.tasks].sort(
        (a, b) =>
            Number(isPinned(b.id)) - Number(isPinned(a.id)) ||
            time(a) - time(b)
    );

    const visible = showAll
        ? sorted
        : sorted.slice(0, ITEM_LIMIT);

    return (
        <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">

            {/* Tabs */}
            <div className="flex border-b border-zinc-200 dark:border-zinc-800">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        aria-pressed={activeTab === tab.id}
                        onClick={() => {
                            setActiveTab(tab.id);
                            setShowAll(false);
                        }}
                        className={`flex-1 px-2 py-3 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab.id
                                ? "border-zinc-900 dark:border-white text-zinc-900 dark:text-white"
                                : "border-transparent text-zinc-600 dark:text-zinc-300"
                        }`}
                    >
                        {tab.label}{" "}
                        <span
                            className={
                                tab.id === "overdue" && tab.tasks.length
                                    ? "text-red-600 dark:text-red-400"
                                    : tab.id === "progress" && tab.tasks.length
                                    ? "text-amber-600 dark:text-amber-400"
                                    : ""
                            }
                        >
                            ({tab.tasks.length})
                        </span>
                    </button>
                ))}
            </div>

            {/* Task List */}
            {sorted.length === 0 ? (
                <p className="p-8 text-center text-sm text-zinc-600 dark:text-zinc-300">
                    {current.empty}
                </p>
            ) : (
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {visible.map((task) => {
                        const due = getDueLabel(task);

                        return (
                            <li key={task.id} className="p-4">

                                {/* Task Header */}
                                <div className="flex items-start justify-between gap-2">

                                    <p className="min-w-0 flex-1 truncate text-zinc-800 dark:text-zinc-200">
                                        {task.title}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => togglePin(task.id)}
                                        aria-pressed={isPinned(task.id)}
                                        aria-label={`${isPinned(task.id) ? "Unpin" : "Pin"} ${task.title}`}
                                        title={isPinned(task.id) ? "Unpin" : "Pin"}
                                        className="shrink-0 rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                    >
                                        <Pin
                                            className={`size-4 ${
                                                isPinned(task.id)
                                                    ? "fill-blue-500 text-blue-600 dark:text-blue-400"
                                                    : "text-zinc-600 dark:text-zinc-300"
                                            }`}
                                        />
                                    </button>

                                    <span
                                        className={`shrink-0 px-2 py-1 rounded text-xs ${
                                            statusColors[task.status] || statusColors.TODO
                                        }`}
                                    >
                                        {task.status.replace("_", " ")}
                                    </span>
                                </div>

                                {/* Due Date */}
                                {due && (
                                    <p className={`mt-1 text-sm ${due.color}`}>
                                        {due.text}
                                    </p>
                                )}

                                {/* I'm Stuck Button */}
                                <div className="mt-3 flex justify-end">
                                    {task.status !== "DONE" && (
                                        <ImStuckButton task={task} />
                                    )}
                                </div>

                            </li>
                        );
                    })}
                </ul>
            )}

            {/* View All */}
            {sorted.length > ITEM_LIMIT && (
                <button
                    type="button"
                    onClick={() => setShowAll((prev) => !prev)}
                    className="w-full border-t border-zinc-200 dark:border-zinc-800 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-200"
                >
                    {showAll
                        ? "Show less"
                        : `View all (${sorted.length})`}
                </button>
            )}
        </div>
    );
};

export default TasksCard;
