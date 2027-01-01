
import { Plus, Save } from "lucide-react";
import { useEffect, useState } from "react";
import AddProjectMember from "./AddProjectMember";
import ConfirmDialog from "./ConfirmDialog";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { api, runAction } from "../api";

export default function ProjectSettings({ project }) {
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        status: "PLANNING",
        priority: "MEDIUM",
        start_date: "",
        end_date: "",
        progress: 0,
    });

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const formatDate = (date) => {
        if (!date) return "";
        return String(date).slice(0, 10);
    };

    // Load project data
    useEffect(() => {
        if (project) {
            setFormData({
                name: project.name || "",
                description: project.description || "",
                status: project.status || "PLANNING",
                priority: project.priority || "MEDIUM",
                start_date: formatDate(
                    project.start_date || project.startDate
                ),
                end_date: formatDate(
                    project.end_date || project.endDate
                ),
                progress: Number(project.progress || 0),
            });
        }
    }, [project]);

    // Handle input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Save project
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.start_date && formData.end_date) {
            if (formData.end_date < formData.start_date) {
                alert("End date cannot be earlier than start date.");
                return;
            }
        }

        setIsSubmitting(true);

        try {
            const {
                name,
                description,
                status,
                priority,
                start_date,
                end_date,
                progress,
            } = formData;

            await runAction(
                dispatch,
                () => api(`/projects/${project.id || project._id}`, {
                    method: "PUT",
                    body: {
                        name,
                        description,
                        status,
                        priority,
                        progress,
                        start_date: start_date || null,
                        end_date: end_date || null,
                    },
                }),
                "Project saved"
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete project
    const handleDelete = async () => {
        if (isDeleting) return;

        setIsDeleting(true);

        try {
            const success = await runAction(
                dispatch,
                () => api(`/projects/${project.id || project._id}`, {
                    method: "DELETE",
                }),
                "Project deleted"
            );

            if (success) {
                setIsDeleteDialogOpen(false);
                navigate("/projects");
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const inputClasses =
        "w-full px-3 py-2 rounded mt-2 border text-sm dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-300";

    const cardClasses =
        "rounded-lg border p-6 not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border-zinc-300 dark:border-zinc-800";

    const labelClasses =
        "text-sm text-zinc-600 dark:text-zinc-400";

    return (
        <>
            {/* Smooth settings entrance animation */}
            <div className="settings-page grid lg:grid-cols-2 gap-8">

                {/* Project Details */}
                <div className={cardClasses}>

                    <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-300 mb-4">
                        Project Details
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-4">

                        {/* Name */}
                        <div className="space-y-2">
                            <label className={labelClasses}>
                                Project Name
                            </label>

                            <input
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className={inputClasses}
                                required
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className={labelClasses}>
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                className={inputClasses + " h-24"}
                            />
                        </div>

                        {/* Status & Priority */}
                        <div className="grid grid-cols-2 gap-4">

                            <div className="space-y-2">
                                <label className={labelClasses}>
                                    Status
                                </label>

                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                    className={inputClasses}
                                >
                                    <option value="PLANNING">Planning</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="ON_HOLD">On Hold</option>
                                    <option value="COMPLETED">Completed</option>
                                    <option value="CANCELLED">Cancelled</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className={labelClasses}>
                                    Priority
                                </label>

                                <select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                    className={inputClasses}
                                >
                                    <option value="LOW">Low</option>
                                    <option value="MEDIUM">Medium</option>
                                    <option value="HIGH">High</option>
                                </select>
                            </div>

                        </div>

                        {/* Project Timeline */}
                        <div className="border border-blue-200 dark:border-blue-900 rounded-lg p-4 space-y-4">

                            <div>
                                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-200">
                                    Project Timeline
                                </h3>

                                <p className="text-xs text-zinc-500 mt-1">
                                    Set your project duration to enable Gemini AI milestone generation.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <div className="space-y-2">
                                    <label className={labelClasses}>
                                        Project Start Date
                                    </label>

                                    <input
                                        type="date"
                                        name="start_date"
                                        value={formData.start_date}
                                        onChange={handleChange}
                                        className={inputClasses}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className={labelClasses}>
                                        Project End Date
                                    </label>

                                    <input
                                        type="date"
                                        name="end_date"
                                        value={formData.end_date}
                                        min={formData.start_date || undefined}
                                        onChange={handleChange}
                                        className={inputClasses}
                                        required
                                    />
                                </div>

                            </div>
                        </div>

                        {/* Progress */}
                        <div className="space-y-2">
                            <label className={labelClasses}>
                                Progress: {formData.progress}%
                            </label>

                            <input
                                type="range"
                                min="0"
                                max="100"
                                step="5"
                                name="progress"
                                value={formData.progress}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        progress: Number(e.target.value),
                                    }))
                                }
                                className="w-full accent-blue-500 dark:accent-blue-400"
                            />
                        </div>

                        {/* Save Button */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="ml-auto flex items-center text-sm justify-center gap-2 bg-gradient-to-br from-blue-500 to-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                        >
                            <Save className="size-4" />
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </button>

                    </form>

                    {/* Delete Project */}
                    <button
                        type="button"
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="mt-4 text-sm text-red-600 hover:text-red-700 dark:text-red-400 transition-colors"
                    >
                        Delete project
                    </button>

                </div>

                {/* Team Members */}
                <div className="space-y-6">

                    <div className={cardClasses}>

                        <div className="flex items-center justify-between gap-4">

                            <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-300 mb-4">
                                Team Members

                                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                                    ({project.members?.length || 0})
                                </span>
                            </h2>

                            <button
                                type="button"
                                onClick={() => setIsDialogOpen(true)}
                                className="p-2 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                                <Plus className="size-4 text-zinc-900 dark:text-zinc-300" />
                            </button>

                            <AddProjectMember
                                isDialogOpen={isDialogOpen}
                                setIsDialogOpen={setIsDialogOpen}
                            />

                        </div>

                        {project.members?.length > 0 && (
                            <div className="space-y-2 mt-2 max-h-32 overflow-y-auto">

                                {project.members.map((member, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between px-3 py-2 rounded dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-300"
                                    >
                                        <span>
                                            {member?.user?.email || "Unknown"}
                                        </span>

                                        {project.team_lead === member?.user?.id && (
                                            <span className="px-2 py-0.5 rounded-xs ring ring-zinc-200 dark:ring-zinc-600">
                                                Team Lead
                                            </span>
                                        )}
                                    </div>
                                ))}

                            </div>
                        )}

                    </div>

                </div>

            </div>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                title="Delete Project?"
                message={`Are you sure you want to delete "${project.name}" and all its tasks? This action cannot be undone.`}
                onConfirm={handleDelete}
                onCancel={() => setIsDeleteDialogOpen(false)}
                loading={isDeleting}
            />
        </>
    );
}
