
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { api, runAction } from "../api";
import SimilarTasks from "./SimilarTasks";

const fieldClass =
    "w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1";

const emptyForm = {
    title: "",
    description: "",
    type: "TASK",
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: "",
    due_date: "",
};

export default function CreateTaskDialog({
    showCreateTask,
    setShowCreateTask,
    projectId,
}) {
    const currentWorkspace = useSelector(
        (state) => state.workspace?.currentWorkspace || null
    );

    const project = currentWorkspace?.projects?.find(
        (p) => p.id === projectId
    );

    const teamMembers = project?.members || [];
    const dispatch = useDispatch();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [formData, setFormData] = useState(emptyForm);

    // Prevent background scrolling while dialog is open.
    useEffect(() => {
        if (!showCreateTask) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [showCreateTask]);

    const fillWithAI = async () => {
        if (!formData.title.trim() || isGenerating) return;

        setIsGenerating(true);

        try {
            const result = await api("/ai/task", {
                method: "POST",
                body: { goal: formData.title },
            });

            setFormData((prev) => ({
                ...prev,
                description: result.description || prev.description,
                type: result.type || prev.type,
                priority: result.priority || prev.priority,
            }));
        } catch (error) {
            toast.error(error.message || "Generation failed");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting) return;

        setIsSubmitting(true);
        setShowCreateTask(false);

        const toastId = toast.loading("Creating task...");

        const ok = await runAction(
            dispatch,
            () =>
                api(`/projects/${projectId}/tasks`, {
                    method: "POST",
                    body: formData,
                }),
            "Task created"
        );

        toast.dismiss(toastId);
        setIsSubmitting(false);

        if (ok) {
            setFormData(emptyForm);
        } else {
            setShowCreateTask(true);
        }
    };

    if (!showCreateTask) return null;

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-task-title"
                className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-zinc-300 bg-white p-6 text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            >
                <h2
                    id="create-task-title"
                    className="mb-4 text-xl font-bold"
                >
                    Create New Task
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            Title
                        </label>

                        <div className="flex gap-2">
                            <input
                                value={formData.title}
                                maxLength={500}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        title: e.target.value,
                                    }))
                                }
                                placeholder="Task title"
                                className={fieldClass}
                                required
                            />

                            <button
                                type="button"
                                onClick={fillWithAI}
                                disabled={
                                    isGenerating || !formData.title.trim()
                                }
                                className="mt-1 shrink-0 rounded bg-purple-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                            >
                                {isGenerating ? "Writing..." : "Fill with AI"}
                            </button>
                        </div>

                        <SimilarTasks
                            projectId={projectId}
                            title={formData.title}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            Description
                        </label>

                        <textarea
                            value={formData.description}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    description: e.target.value,
                                }))
                            }
                            placeholder="Describe the task"
                            className={`${fieldClass} h-24`}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">
                                Type
                            </label>

                            <select
                                value={formData.type}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        type: e.target.value,
                                    }))
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="BUG">Bug</option>
                                <option value="FEATURE">Feature</option>
                                <option value="TASK">Task</option>
                                <option value="IMPROVEMENT">Improvement</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">
                                Priority
                            </label>

                            <select
                                value={formData.priority}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        priority: e.target.value,
                                    }))
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">
                                Assignee
                            </label>

                            <select
                                value={formData.assigneeId}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        assigneeId: e.target.value,
                                    }))
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="">Unassigned</option>

                                {teamMembers.map((member) => (
                                    <option
                                        key={member?.user?.id}
                                        value={member?.user?.id}
                                    >
                                        {member?.user?.email}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">
                                Status
                            </label>

                            <select
                                value={formData.status}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        status: e.target.value,
                                    }))
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="TODO">To Do</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="DONE">Done</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            Due Date
                        </label>

                        <div className="flex items-center gap-2">
                            <CalendarIcon className="size-5 text-zinc-500 dark:text-zinc-400" />

                            <input
                                type="date"
                                required
                                value={formData.due_date}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        due_date: e.target.value,
                                    }))
                                }
                                min={format(new Date(), "yyyy-MM-dd")}
                                className={`${fieldClass} dark:[color-scheme:dark]`}
                            />
                        </div>

                        {formData.due_date && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                {format(
                                    new Date(`${formData.due_date}T00:00:00`),
                                    "PPP"
                                )}
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowCreateTask(false)}
                            className="rounded border border-zinc-300 px-5 py-2 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting || isGenerating}
                            className="rounded bg-gradient-to-br from-blue-500 to-blue-600 px-5 py-2 text-sm text-white transition hover:opacity-90 disabled:opacity-50"
                        >
                            {isSubmitting ? "Creating..." : "Create Task"}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
