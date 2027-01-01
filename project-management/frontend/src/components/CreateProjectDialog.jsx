
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addDays, format } from "date-fns";
import toast from "react-hot-toast";
import { api, runAction, loadWorkspaces } from "../api";

const emptyForm = {
    name: "",
    description: "",
    status: "PLANNING",
    priority: "MEDIUM",
    start_date: "",
    end_date: "",
    team_members: [],
    team_lead: "",
    progress: 0,
};

const fieldClass =
    "mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200";

const CreateProjectDialog = ({ isDialogOpen, setIsDialogOpen }) => {
    const { currentWorkspace } = useSelector((state) => state.workspace);
    const dispatch = useDispatch();

    const [formData, setFormData] = useState(emptyForm);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // AI states
    const [idea, setIdea] = useState("");
    const [aiTasks, setAiTasks] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);

    // Prevent background scrolling while dialog is open.
    useEffect(() => {
        if (!isDialogOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isDialogOpen]);

    // Generate project details using AI
    const generateWithAI = async () => {
        if (!idea.trim() || isGenerating) return;

        setIsGenerating(true);

        try {
            const result = await api("/ai/project", {
                method: "POST",
                body: { goal: idea },
            });

            setFormData((prev) => ({
                ...prev,
                name: result.name || "",
                description: result.description || "",
                priority: result.priority || "MEDIUM",
            }));

            setAiTasks(result.tasks || []);
        } catch (error) {
            toast.error(error.message || "Generation failed");
        } finally {
            setIsGenerating(false);
        }
    };

    // Save AI-generated tasks after project creation
    const saveAiTasks = async (projectId, workspaceId, oldIds, name) => {
        try {
            let id = projectId;

            // Find the newly created project if the response has no ID.
            if (!id) {
                const workspaces = await api("/workspaces");

                id = workspaces
                    .find((w) => w.id === workspaceId)
                    ?.projects.find(
                        (p) =>
                            !oldIds.has(p.id) &&
                            p.name.trim() === name.trim()
                    )?.id;
            }

            if (!id) {
                throw new Error(
                    "Project created, but tasks could not be added"
                );
            }

            const today = format(new Date(), "yyyy-MM-dd");

            const dueDate =
                formData.end_date >= today
                    ? formData.end_date
                    : format(addDays(new Date(), 7), "yyyy-MM-dd");

            const results = await Promise.allSettled(
                aiTasks.map((task) =>
                    api(`/projects/${id}/tasks`, {
                        method: "POST",
                        body: {
                            title: task.title,
                            description: task.description,
                            type: task.type,
                            priority: task.priority,
                            status: "TODO",
                            assigneeId: "",
                            due_date: dueDate,
                        },
                    })
                )
            );

            const failed = results.filter(
                (result) => result.status === "rejected"
            ).length;

            if (failed) {
                toast.error(`${failed} AI task(s) could not be added`);
            } else {
                toast.success("AI tasks added");
            }

            await dispatch(loadWorkspaces());
        } catch (error) {
            toast.error(error.message);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!currentWorkspace || isSubmitting) return;

        setIsSubmitting(true);
        setIsDialogOpen(false);

        const toastId = toast.loading("Creating project...");

        const workspaceId = currentWorkspace.id;

        const oldIds = new Set(
            (currentWorkspace.projects || []).map((p) => p.id)
        );

        let created;

        const ok = await runAction(
            dispatch,
            async () => {
                created = await api(
                    `/workspaces/${workspaceId}/projects`,
                    {
                        method: "POST",
                        body: {
                            ...formData,
                            start_date: formData.start_date || null,
                            end_date: formData.end_date || null,
                        },
                    }
                );
            },
            "Project created"
        );

        toast.dismiss(toastId);

        if (ok) {
            if (aiTasks.length > 0) {
                await saveAiTasks(
                    created?.id,
                    workspaceId,
                    oldIds,
                    formData.name
                );
            }

            setFormData(emptyForm);
            setIdea("");
            setAiTasks([]);
        } else {
            setIsDialogOpen(true);
        }

        setIsSubmitting(false);
    };

    const removeTeamMember = (email) => {
        setFormData((prev) => ({
            ...prev,
            team_members: prev.team_members.filter(
                (member) => member !== email
            ),
        }));
    };

    if (!isDialogOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 text-left backdrop-blur-sm dark:bg-black/70">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-project-title"
                className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 sm:p-6"
            >
                {/* Close Button */}
                <button
                    type="button"
                    aria-label="Close dialog"
                    onClick={() => setIsDialogOpen(false)}
                    className="absolute right-3 top-3 rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                    <XIcon className="size-5" />
                </button>

                {/* Header */}
                <h2
                    id="create-project-title"
                    className="mb-1 pr-8 text-xl font-medium"
                >
                    Create New Project
                </h2>

                {currentWorkspace && (
                    <p className="mb-4 break-words text-sm text-zinc-600 dark:text-zinc-400">
                        In workspace:{" "}
                        <span className="text-blue-600 dark:text-blue-400">
                            {currentWorkspace.name}
                        </span>
                    </p>
                )}

                {/* AI Box */}
                <div className="mb-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                    <label className="block text-sm">
                        Describe your idea
                    </label>

                    <div className="flex gap-2">
                        <input
                            value={idea}
                            maxLength={500}
                            onChange={(e) => setIdea(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && generateWithAI()
                            }
                            placeholder="e.g. Food delivery app"
                            className={fieldClass}
                        />

                        <button
                            type="button"
                            onClick={generateWithAI}
                            disabled={
                                isGenerating ||
                                isSubmitting ||
                                !idea.trim()
                            }
                            className="mt-1 shrink-0 rounded bg-purple-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                        >
                            {isGenerating
                                ? "Generating..."
                                : "Generate with AI"}
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Project Name */}
                    <div>
                        <label className="mb-1 block text-sm">
                            Project Name
                        </label>

                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    name: e.target.value,
                                })
                            }
                            placeholder="Enter project name"
                            className={fieldClass}
                            required
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-1 block text-sm">
                            Description
                        </label>

                        <textarea
                            value={formData.description}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    description: e.target.value,
                                })
                            }
                            placeholder="Describe your project"
                            className={`${fieldClass} h-20 resize-y`}
                        />
                    </div>

                    {/* Suggested Tasks */}
                    {aiTasks.length > 0 && (
                        <div>
                            <p className="mb-1 text-sm">
                                Suggested tasks ({aiTasks.length})
                            </p>

                            <ul className="space-y-1">
                                {aiTasks.map((task, i) => (
                                    <li
                                        key={i}
                                        className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
                                    >
                                        <span>{task.title}</span>

                                        <button
                                            type="button"
                                            aria-label={`Remove ${task.title}`}
                                            onClick={() =>
                                                setAiTasks((prev) =>
                                                    prev.filter(
                                                        (_, index) => index !== i
                                                    )
                                                )
                                            }
                                            className="shrink-0 rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                        >
                                            <XIcon className="size-3" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Status & Priority */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                        <div>
                            <label className="mb-1 block text-sm">
                                Status
                            </label>

                            <select
                                value={formData.status}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        status: e.target.value,
                                    })
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="PLANNING">Planning</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="ON_HOLD">On Hold</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm">
                                Priority
                            </label>

                            <select
                                value={formData.priority}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        priority: e.target.value,
                                    })
                                }
                                className={`${fieldClass} cursor-pointer`}
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                        <div>
                            <label className="mb-1 block text-sm">
                                Start Date
                            </label>

                            <input
                                type="date"
                                value={formData.start_date}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        start_date: e.target.value,
                                    })
                                }
                                className={`${fieldClass} cursor-pointer`}
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm">
                                End Date
                            </label>

                            <input
                                type="date"
                                value={formData.end_date}
                                min={formData.start_date || undefined}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        end_date: e.target.value,
                                    })
                                }
                                className={`${fieldClass} cursor-pointer`}
                            />
                        </div>
                    </div>

                    {/* Project Lead */}
                    <div>
                        <label className="mb-1 block text-sm">
                            Project Lead
                        </label>

                        <select
                            value={formData.team_lead}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    team_lead: e.target.value,
                                    team_members: e.target.value
                                        ? [
                                              ...new Set([
                                                  ...formData.team_members,
                                                  e.target.value,
                                              ]),
                                          ]
                                        : formData.team_members,
                                })
                            }
                            className={`${fieldClass} cursor-pointer`}
                        >
                            <option value="">No lead</option>

                            {currentWorkspace?.members?.map((member) => (
                                <option
                                    key={member.user.email}
                                    value={member.user.email}
                                >
                                    {member.user.email}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Team Members */}
                    <div>
                        <label className="mb-1 block text-sm">
                            Team Members
                        </label>

                        <select
                            value=""
                            className={`${fieldClass} cursor-pointer`}
                            onChange={(e) => {
                                const email = e.target.value;

                                if (
                                    email &&
                                    !formData.team_members.includes(email)
                                ) {
                                    setFormData((prev) => ({
                                        ...prev,
                                        team_members: [
                                            ...prev.team_members,
                                            email,
                                        ],
                                    }));
                                }
                            }}
                        >
                            <option value="">Add team members</option>

                            {currentWorkspace?.members
                                ?.filter(
                                    (member) =>
                                        !formData.team_members.includes(
                                            member.user.email
                                        )
                                )
                                .map((member) => (
                                    <option
                                        key={member.user.email}
                                        value={member.user.email}
                                    >
                                        {member.user.email}
                                    </option>
                                ))}
                        </select>

                        {/* Selected Members */}
                        {formData.team_members.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {formData.team_members.map((email) => (
                                    <div
                                        key={email}
                                        className="flex max-w-full items-center gap-1 break-all rounded-md bg-blue-200/50 px-2 py-1 text-sm text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                                    >
                                        <span className="break-all">
                                            {email}
                                        </span>

                                        <button
                                            type="button"
                                            aria-label={`Remove ${email}`}
                                            onClick={() =>
                                                removeTeamMember(email)
                                            }
                                            className="ml-1 shrink-0 rounded hover:bg-blue-300/30 dark:hover:bg-blue-500/30"
                                        >
                                            <XIcon className="size-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex flex-wrap justify-end gap-3 border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={() => setIsDialogOpen(false)}
                            className="rounded border border-zinc-300 px-4 py-2 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                isSubmitting ||
                                isGenerating ||
                                !currentWorkspace
                            }
                            className="rounded bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-2 text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting ? "Creating..." : "Create Project"}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default CreateProjectDialog;
