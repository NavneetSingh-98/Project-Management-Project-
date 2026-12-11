
import { useState } from "react";
import { XIcon } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { api, runAction } from "../api";

const CreateProjectDialog = ({ isDialogOpen, setIsDialogOpen }) => {
    const { currentWorkspace } = useSelector(
        (state) => state.workspace
    );

    const dispatch = useDispatch();

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        status: "PLANNING",
        priority: "MEDIUM",
        start_date: "",
        end_date: "",
        team_members: [],
        team_lead: "",
        progress: 0,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!currentWorkspace || isSubmitting) return;

        setIsSubmitting(true);

        try {
            const ok = await runAction(
                dispatch,
                () =>
                    api(
                        `/workspaces/${currentWorkspace.id}/projects`,
                        {
                            method: "POST",
                            body: {
                                ...formData,
                                start_date: formData.start_date || null,
                                end_date: formData.end_date || null,
                            },
                        }
                    ),
                "Project created"
            );

            if (ok) {
                setFormData({
                    name: "",
                    description: "",
                    status: "PLANNING",
                    priority: "MEDIUM",
                    start_date: "",
                    end_date: "",
                    team_members: [],
                    team_lead: "",
                    progress: 0,
                });

                setIsDialogOpen(false);
            }
        } finally {
            setIsSubmitting(false);
        }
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

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/20 p-4 text-left backdrop-blur dark:bg-black/60 sm:items-center sm:p-6">

            {/* Dialog */}
            <div className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 sm:max-h-[calc(100dvh-3rem)] sm:p-6">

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
                <h2 className="mb-1 pr-8 text-xl font-medium">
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
                            className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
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
                            className="mt-1 h-20 w-full min-w-0 resize-y rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                        />
                    </div>

                    {/* Status & Priority */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 cursor-pointer">
                        <div>
                            <label className="mb-1 block text-sm cursor-pointer">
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
                                className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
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
                                className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 cursor-pointer">
                        <div>
                            <label className="mb-1 block text-sm cursor-pointer">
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
                                className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm cursor-pointer">
                                End Date
                            </label>

                            <input
                                type="date"
                                value={formData.end_date}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        end_date: e.target.value,
                                    })
                                }
                                min={
                                    formData.start_date
                                        ? new Date(formData.start_date)
                                              .toISOString()
                                              .split("T")[0]
                                        : undefined
                                }
                                className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Project Lead */}
                    <div>
                        <label className="mb-1 block text-sm cursor-pointer">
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
                            className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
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
                        <label className="mb-1 block text-sm cursor-pointer">
                            Team Members
                        </label>

                        <select
                            value=""
                            className="mt-1 w-full min-w-0 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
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
                            disabled={isSubmitting || !currentWorkspace}
                            className="rounded bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-2 text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting
                                ? "Creating..."
                                : "Create Project"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateProjectDialog;
