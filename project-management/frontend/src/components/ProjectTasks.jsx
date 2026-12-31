import { format } from "date-fns";
import { useDispatch, useSelector } from "react-redux";
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, runAction } from "../api";
import { removeTasks, updateTask, setWorkspaces } from "../features/workspaceSlice";
import { usePinnedTasks } from "./usePinnedTasks";
import ImStuckButton from "./ImStuckButton";

import {
    Bug,
    CalendarIcon,
    GitCommit,
    Loader2,
    MessageSquare,
    Pin,
    Square,
    Trash,
    Undo2,
    XIcon,
    Zap
} from "lucide-react";

const typeIcons = {
    BUG: { icon: Bug, color: "text-red-600 dark:text-red-400" },
    FEATURE: { icon: Zap, color: "text-blue-600 dark:text-blue-400" },
    TASK: { icon: Square, color: "text-green-600 dark:text-green-400" },
    IMPROVEMENT: { icon: GitCommit, color: "text-purple-600 dark:text-purple-400" },
    OTHER: { icon: MessageSquare, color: "text-amber-600 dark:text-amber-400" },
};

const priorityTexts = {
    LOW: {
        background: "bg-red-100 dark:bg-red-950",
        prioritycolor: "text-red-600 dark:text-red-400"
    },
    MEDIUM: {
        background: "bg-blue-100 dark:bg-blue-950",
        prioritycolor: "text-blue-600 dark:text-blue-400"
    },
    HIGH: {
        background: "bg-emerald-100 dark:bg-emerald-950",
        prioritycolor: "text-emerald-600 dark:text-emerald-400"
    },
};

const ProjectTasks = ({ tasks = [] }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [selectedTasks, setSelectedTasks] = useState([]);
    const { isPinned, togglePin } = usePinnedTasks();

    const [filters, setFilters] = useState({
        status: "",
        type: "",
        priority: "",
        assignee: "",
    });

    const assigneeList = useMemo(
        () => Array.from(
            new Set(tasks.map((t) => t.assignee?.name).filter(Boolean))
        ),
        [tasks]
    );

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const { status, type, priority, assignee } = filters;

            return (
                (!status || task.status === status) &&
                (!type || task.type === type) &&
                (!priority || task.priority === priority) &&
                (!assignee || task.assignee?.name === assignee)
            );
        });
    }, [filters, tasks]);

    // Pinned tasks first; the others keep their order
    const orderedTasks = [...filteredTasks].sort(
        (a, b) => Number(isPinned(b.id)) - Number(isPinned(a.id))
    );

    const pinButton = (task) => (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                togglePin(task.id);
            }}
            aria-pressed={isPinned(task.id)}
            aria-label={`${isPinned(task.id) ? "Unpin" : "Pin"} ${task.title}`}
            title={isPinned(task.id) ? "Unpin" : "Pin"}
            className="shrink-0 rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-600"
        >
            <Pin
                className={`size-4 ${
                    isPinned(task.id)
                        ? "fill-blue-500 text-blue-600 dark:text-blue-400"
                        : "text-zinc-500 dark:text-zinc-400"
                }`}
            />
        </button>
    );

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value }));
    };

    // Saved copy of the data, used to undo the screen change if a request fails
    const workspaces = useSelector((state) => state.workspace.workspaces);

    const handleStatusChange = async (taskId, newStatus) => {
        const before = workspaces;
        dispatch(updateTask({ id: taskId, changes: { status: newStatus } }));

        const ok = await runAction(
            dispatch,
            () => api(`/tasks/${taskId}`, {
                method: "PATCH",
                body: { status: newStatus }
            }),
            "Task status updated"
        );

        if (!ok) dispatch(setWorkspaces(before));
    };

    const [undo, setUndo] = useState(null);
    const [busy, setBusy] = useState("");

    // Hide Undo button after 8 seconds
    useEffect(() => {
        if (!undo) return;

        const timer = setTimeout(() => setUndo(null), 8000);

        return () => clearTimeout(timer);
    }, [undo]);

    const projects = useSelector(
        (state) => state.workspace.currentWorkspace?.projects || []
    );

    const handleAssign = async (taskId, assigneeId) => {
        const before = workspaces;
        const assignee =
            projects
                .flatMap((p) => p.members || [])
                .find(({ user }) => user.id === assigneeId)?.user || null;
        dispatch(updateTask({ id: taskId, changes: { assignee, assigneeId: assigneeId || null } }));

        const ok = await runAction(
            dispatch,
            () => api(`/tasks/${taskId}`, {
                method: "PATCH",
                body: { assigneeId }
            }),
            "Assignee updated"
        );

        if (!ok) dispatch(setWorkspaces(before));
    };

    const assigneeSelect = (task) => (
        <select
            aria-label={`Assignee for ${task.title}`}
            value={task.assignee?.id || ""}
            onChange={(e) => handleAssign(task.id, e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="min-w-0 max-w-44 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1 text-sm text-zinc-900 dark:text-zinc-200 cursor-pointer"
        >
            <option value="">Unassigned</option>

            {(projects.find((p) => p.id === task.projectId)?.members || [])
                .map(({ user }) => (
                    <option key={user.id} value={user.id}>
                        {user.name || user.email}
                    </option>
                ))}
        </select>
    );

    const handleDelete = async () => {
        if (busy) return;

        const ids = selectedTasks;
        const before = workspaces;
        let batch;

        setBusy("delete");

        // hide the tasks right away
        dispatch(removeTasks(ids));
        setSelectedTasks([]);

        const ok = await runAction(
            dispatch,
            async () => {
                batch = await api("/tasks/trash", {
                    method: "POST",
                    body: { ids }
                });
            },
            "Tasks deleted"
        );

        setBusy("");

        if (ok) {
            setUndo({
                batchId: batch.batchId,
                count: ids.length
            });
        } else {
            // bring the tasks back
            dispatch(setWorkspaces(before));
            setSelectedTasks(ids);
        }
    };

    const handleUndo = async () => {
        const { batchId } = undo;

        setUndo(null);
        setBusy("restore");

        await runAction(
            dispatch,
            () => api(`/tasks/trash/${batchId}/restore`, {
                method: "POST"
            }),
            "Restored"
        );

        setBusy("");
    };

    const resetFilters = () => {
        setFilters({
            status: "",
            type: "",
            priority: "",
            assignee: ""
        });
    };

    const filterOptions = {
        status: [
            { label: "All Statuses", value: "" },
            { label: "To Do", value: "TODO" },
            { label: "In Progress", value: "IN_PROGRESS" },
            { label: "Done", value: "DONE" },
        ],

        type: [
            { label: "All Types", value: "" },
            { label: "Task", value: "TASK" },
            { label: "Bug", value: "BUG" },
            { label: "Feature", value: "FEATURE" },
            { label: "Improvement", value: "IMPROVEMENT" },
            { label: "Other", value: "OTHER" },
        ],

        priority: [
            { label: "All Priorities", value: "" },
            { label: "Low", value: "LOW" },
            { label: "Medium", value: "MEDIUM" },
            { label: "High", value: "HIGH" },
        ],

        assignee: [
            { label: "All Assignees", value: "" },
            ...assigneeList.map((name) => ({
                label: name,
                value: name
            })),
        ],
    };

    return (
        <div>

            {/* Filters + Smart Blocker */}
            <div className="flex flex-wrap items-center gap-3 mb-4">

                {/* Status, Type, Priority, Assignee Filters */}
                {["status", "type", "priority", "assignee"].map((name) => (
                    <select
                        key={name}
                        name={name}
                        value={filters[name]}
                        onChange={handleFilterChange}
                        className="max-w-full border not-dark:bg-white border-zinc-300 dark:border-zinc-800 outline-none px-3 py-2 rounded-lg text-sm text-zinc-900 dark:text-zinc-200"
                    >
                        {filterOptions[name].map((opt) => (
                            <option key={opt.value || "all"} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                ))}

                {/* I'm Stuck Button */}
                <div className="w-full sm:w-auto">
                    <ImStuckButton tasks={tasks} />
                </div>

                {/* Reset Filters */}
                {(filters.status || filters.type || filters.priority || filters.assignee) && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="px-3 py-2 flex items-center gap-2 rounded-lg bg-gradient-to-br from-purple-400 to-purple-500 text-white text-sm transition-colors"
                    >
                        <XIcon className="size-3" />
                        Reset
                    </button>
                )}

                {/* Delete Selected Tasks */}
                {(selectedTasks.length > 0 || busy === "delete") && (
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={!!busy}
                        className="disabled:opacity-70 disabled:cursor-wait px-3 py-2 flex items-center gap-2 rounded-lg bg-gradient-to-br from-indigo-400 to-indigo-500 text-white text-sm pop-in delete-btn"
                    >
                        {busy === "delete" ? (
                            <Loader2 className="size-3 animate-spin" />
                        ) : (
                            <Trash className="size-3 trash-icon" />
                        )}

                        {busy === "delete" ? "Deleting..." : "Delete"}
                    </button>
                )}

                {/* Restoring */}
                {busy === "restore" && (
                    <span
                        role="status"
                        className="px-3 py-2 flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400"
                    >
                        <Loader2 className="size-3 animate-spin" />
                        Restoring...
                    </span>
                )}

                {/* Undo Delete */}
                {undo && (
                    <button
                        type="button"
                        onClick={handleUndo}
                        key={undo.batchId}
                        className="pop-in undo-btn px-3 py-2 flex items-center gap-2 rounded-lg border border-blue-500 text-blue-600 dark:text-blue-400 text-sm"
                    >
                        <Undo2 className="size-3" />
                        Undo delete ({undo.count})
                    </button>
                )}
            </div>

            {/* Tasks Table */}
            <div className="overflow-auto rounded-lg lg:border border-zinc-300 dark:border-zinc-800">

                <div className="w-full">

                    {/* Desktop/Table View */}
                    <div className="hidden lg:block overflow-x-auto">

                        <table className="min-w-full text-sm text-left not-dark:bg-white text-zinc-900 dark:text-zinc-300">

                            <thead className="text-xs uppercase dark:bg-zinc-800/70 text-zinc-500 dark:text-zinc-400">
                                <tr>
                                    <th className="pl-2 pr-1">
                                        <input
                                            onChange={() =>
                                                selectedTasks.length > 1
                                                    ? setSelectedTasks([])
                                                    : setSelectedTasks(tasks.map((t) => t.id))
                                            }
                                            checked={
                                                tasks.length > 0 &&
                                                selectedTasks.length === tasks.length
                                            }
                                            type="checkbox"
                                            className="size-3 accent-zinc-600 dark:accent-zinc-500"
                                        />
                                    </th>

                                    <th className="px-4 pl-0 py-3">Title</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3">Priority</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Assignee</th>
                                    <th className="px-4 py-3">Due Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredTasks.length > 0 ? (
                                    orderedTasks.map((task) => {
                                        const { icon: Icon, color } = typeIcons[task.type] || {};
                                        const { background, prioritycolor } = priorityTexts[task.priority] || {};

                                        return (
                                            <tr
                                                key={task.id}
                                                onClick={() => navigate(
                                                    `/taskDetails?projectId=${task.projectId}&taskId=${task.id}`
                                                )}
                                                className="border-t border-zinc-300 dark:border-zinc-800 group hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-all cursor-pointer"
                                            >
                                                <td
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="pl-2 pr-1"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        className="size-3 accent-zinc-600 dark:accent-zinc-500"
                                                        onChange={() =>
                                                            selectedTasks.includes(task.id)
                                                                ? setSelectedTasks(selectedTasks.filter((i) => i !== task.id))
                                                                : setSelectedTasks((prev) => [...prev, task.id])
                                                        }
                                                        checked={selectedTasks.includes(task.id)}
                                                    />
                                                </td>

                                                <td className="px-4 pl-0 py-2">
                                                    <div className="flex items-center gap-2">
                                                        {pinButton(task)}
                                                        {task.title}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-2">
                                                    <div className="flex items-center gap-2">
                                                        {Icon && <Icon className={`size-4 ${color}`} />}
                                                        <span className={`uppercase text-xs ${color}`}>
                                                            {task.type}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-2">
                                                    <span className={`text-xs px-2 py-1 rounded ${background} ${prioritycolor}`}>
                                                        {task.priority}
                                                    </span>
                                                </td>

                                                <td
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="px-4 py-2"
                                                >
                                                    <select
                                                        name="status"
                                                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                                        value={task.status}
                                                        className="group-hover:ring ring-zinc-100 outline-none px-2 pr-4 py-1 rounded text-sm text-zinc-900 dark:text-zinc-200 cursor-pointer"
                                                    >
                                                        <option value="TODO">To Do</option>
                                                        <option value="IN_PROGRESS">In Progress</option>
                                                        <option value="DONE">Done</option>
                                                    </select>
                                                </td>

                                                <td
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="px-4 py-2"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        {task.assignee?.image && (
                                                            <img
                                                                src={task.assignee.image}
                                                                className="size-5 rounded-full"
                                                                alt=""
                                                            />
                                                        )}
                                                        {assigneeSelect(task)}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-2">
                                                    <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                                                        <CalendarIcon className="size-4" />
                                                        {format(new Date(task.due_date), "dd MMMM")}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="text-center text-zinc-500 dark:text-zinc-400 py-6"
                                        >
                                            No tasks found for the selected filters.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile/Card View */}
                    <div className="lg:hidden flex flex-col gap-4">

                        {filteredTasks.length > 0 ? (
                            orderedTasks.map((task) => {
                                const { icon: Icon, color } = typeIcons[task.type] || {};
                                const { background, prioritycolor } = priorityTexts[task.priority] || {};

                                return (
                                    <div
                                        key={task.id}
                                        className="dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-300 dark:border-zinc-800 rounded-lg p-4 flex flex-col gap-2"
                                    >
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-zinc-900 dark:text-zinc-200 text-sm font-semibold">
                                                {task.title}
                                            </h3>

                                            <div className="flex items-center gap-2 shrink-0">
                                                {pinButton(task)}

                                                <input
                                                    type="checkbox"
                                                    className="size-4 accent-zinc-600 dark:accent-zinc-500"
                                                    onChange={() =>
                                                        selectedTasks.includes(task.id)
                                                            ? setSelectedTasks(selectedTasks.filter((i) => i !== task.id))
                                                            : setSelectedTasks((prev) => [...prev, task.id])
                                                    }
                                                    checked={selectedTasks.includes(task.id)}
                                                />
                                            </div>
                                        </div>

                                        <div className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                                            {Icon && <Icon className={`size-4 ${color}`} />}
                                            <span className={`${color} uppercase`}>
                                                {task.type}
                                            </span>
                                        </div>

                                        <div>
                                            <span className={`text-xs px-2 py-1 rounded ${background} ${prioritycolor}`}>
                                                {task.priority}
                                            </span>
                                        </div>

                                        <div>
                                            <label className="text-zinc-600 dark:text-zinc-400 text-xs">
                                                Status
                                            </label>

                                            <select
                                                name="status"
                                                onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                                value={task.status}
                                                className="w-full mt-1 bg-zinc-100 dark:bg-zinc-800 ring-1 ring-zinc-300 dark:ring-zinc-700 outline-none px-2 py-1 rounded text-sm text-zinc-900 dark:text-zinc-200"
                                            >
                                                <option value="TODO">To Do</option>
                                                <option value="IN_PROGRESS">In Progress</option>
                                                <option value="DONE">Done</option>
                                            </select>
                                        </div>

                                        <div className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                                            {task.assignee?.image && (
                                                <img
                                                    src={task.assignee.image}
                                                    className="size-5 rounded-full"
                                                    alt=""
                                                />
                                            )}
                                            {assigneeSelect(task)}
                                        </div>

                                        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                                            <CalendarIcon className="size-4" />
                                            {format(new Date(task.due_date), "dd MMMM")}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-center text-zinc-500 dark:text-zinc-400 py-4">
                                No tasks found for the selected filters.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectTasks;