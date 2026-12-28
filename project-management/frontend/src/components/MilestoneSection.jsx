



import { useEffect, useState } from "react";
import { api } from "../api";
import {
    CalendarDays,
    Check,
    Circle,
    Pencil,
    Plus,
    Trash2,
    X,
    Sparkles,
    LoaderCircle
} from "lucide-react";

import MilestoneCelebration from "./MilestoneCelebration";

const MilestoneSection = ({ projectId, userId, project }) => {

    const [milestones, setMilestones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [requestError, setRequestError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [celebration, setCelebration] = useState({
        open: false,
        title: ""
    });

    const [form, setForm] = useState({
        title: "",
        description: "",
        dueDate: ""
    });

    // Gemini AI states
    const [generating, setGenerating] = useState(false);
    const [aiError, setAiError] = useState("");
    const [aiSuccess, setAiSuccess] = useState("");

    // Load milestones from MongoDB
    useEffect(() => {
        let active = true;

        const loadMilestones = async () => {
            if (!projectId) {
                setMilestones([]);
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setRequestError("");

                const data = await api(
                    `/projects/${projectId}/milestones`
                );

                if (active) {
                    setMilestones(Array.isArray(data) ? data : []);
                }

            } catch (error) {
                console.error("Failed to load milestones:", error);

                if (active) {
                    setRequestError(error.message || "Unable to load milestones.");
                    setMilestones([]);
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadMilestones();

        return () => {
            active = false;
        };
    }, [projectId, userId]);

    const completedCount = milestones.filter(
        (item) => item.completed
    ).length;

    const progress = milestones.length
        ? Math.round((completedCount / milestones.length) * 100)
        : 0;

    const resetForm = () => {
        setForm({
            title: "",
            description: "",
            dueDate: ""
        });

        setEditingId(null);
        setShowForm(false);
        setAiError("");
        setAiSuccess("");
        setRequestError("");
    };

    // Generate milestones using Gemini AI and save them to MongoDB
    const handleGenerateWithAI = async () => {

        setAiError("");
        setAiSuccess("");
        setRequestError("");

        if (!projectId || !project?.name) {
            setAiError("Project information is missing.");
            return;
        }

        const startDate = (
            project.start_date || project.startDate
        )?.toString().slice(0, 10) || "";

        const endDate = (
            project.end_date || project.endDate
        )?.toString().slice(0, 10) || "";

        if (!startDate || !endDate) {
            setAiError(
                "Please add project start date and end date in Project Settings first."
            );
            return;
        }

        if (endDate < startDate) {
            setAiError("Project end date cannot be earlier than start date.");
            return;
        }

        const description = (
            project.description || project.name
        ).slice(0, 500);

        const goal = (
            project.goal || project.description || project.name
        ).slice(0, 500);

        try {
            setGenerating(true);

            // Ask Gemini to generate milestone suggestions
            const data = await api("/ai/milestones", {
                method: "POST",
                body: {
                    projectName: project.name.slice(0, 500),
                    projectDescription: description,
                    goal,
                    startDate,
                    endDate
                }
            });

            if (
                !data?.milestones ||
                !Array.isArray(data.milestones) ||
                data.milestones.length === 0
            ) {
                throw new Error(
                    "Gemini did not return valid milestones. Please try again."
                );
            }

            const generatedMilestones = data.milestones
                .filter((item) => item.title && item.dueDate)
                .map((item) => ({
                    title: String(item.title).trim(),
                    description: String(item.description || "").trim(),
                    dueDate: String(item.dueDate).slice(0, 10),
                    completed: false
                }))
                .filter((item) =>
                    item.dueDate >= startDate &&
                    item.dueDate <= endDate
                );

            if (generatedMilestones.length === 0) {
                throw new Error(
                    "No valid milestones were generated within the project timeline."
                );
            }

            // Save generated milestones to MongoDB
            const savedMilestones = await Promise.all(
                generatedMilestones.map((milestone) =>
                    api(`/projects/${projectId}/milestones`, {
                        method: "POST",
                        body: milestone
                    })
                )
            );

            setMilestones((previous) => [
                ...previous,
                ...savedMilestones
            ]);

            setShowForm(false);
            setEditingId(null);

            setForm({
                title: "",
                description: "",
                dueDate: ""
            });

            setAiSuccess(
                `${savedMilestones.length} milestones generated and saved successfully!`
            );

        } catch (error) {
            console.error("Gemini milestone generation error:", error);

            setAiError(
                error.message || "Something went wrong. Please try again."
            );

            // Refresh from MongoDB in case some generated milestones
            // were saved before a request failed.
            try {
                const latest = await api(
                    `/projects/${projectId}/milestones`
                );
                setMilestones(Array.isArray(latest) ? latest : []);
            } catch (refreshError) {
                console.error("Milestone refresh error:", refreshError);
            }

        } finally {
            setGenerating(false);
        }
    };

    // Add or update milestone manually
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.title.trim()) return;

        if (!form.dueDate) {
            setRequestError("Please select a target date.");
            return;
        }

        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            dueDate: form.dueDate,
            completed: editingId
                ? Boolean(
                    milestones.find((item) => item.id === editingId)?.completed
                )
                : false
        };

        try {
            setSaving(true);
            setRequestError("");

            if (editingId) {
                const updatedMilestone = await api(
                    `/milestones/${editingId}`,
                    {
                        method: "PUT",
                        body: payload
                    }
                );

                setMilestones((previous) =>
                    previous.map((item) =>
                        item.id === editingId
                            ? updatedMilestone
                            : item
                    )
                );

            } else {
                const newMilestone = await api(
                    `/projects/${projectId}/milestones`,
                    {
                        method: "POST",
                        body: payload
                    }
                );

                setMilestones((previous) => [
                    ...previous,
                    newMilestone
                ]);
            }

            resetForm();

        } catch (error) {
            console.error("Milestone save error:", error);
            setRequestError(
                error.message || "Unable to save milestone."
            );

        } finally {
            setSaving(false);
        }
    };

    // Edit milestone
    const handleEdit = (milestone) => {
        setForm({
            title: milestone.title,
            description: milestone.description || "",
            dueDate: milestone.dueDate || ""
        });

        setEditingId(milestone.id);
        setAiError("");
        setAiSuccess("");
        setRequestError("");
        setShowForm(true);
    };

    // Delete milestone from MongoDB
    const handleDelete = async (id) => {
        if (!window.confirm("Delete this milestone?")) return;

        try {
            setRequestError("");

            await api(`/milestones/${id}`, {
                method: "DELETE"
            });

            setMilestones((previous) =>
                previous.filter((item) => item.id !== id)
            );

        } catch (error) {
            console.error("Milestone delete error:", error);
            setRequestError(
                error.message || "Unable to delete milestone."
            );
        }
    };

    // Complete or uncomplete milestone in MongoDB
    const toggleComplete = async (milestone) => {
        const completing = !milestone.completed;

        try {
            setRequestError("");

            const updatedMilestone = await api(
                `/milestones/${milestone.id}`,
                {
                    method: "PUT",
                    body: {
                        title: milestone.title,
                        description: milestone.description || "",
                        dueDate: milestone.dueDate,
                        completed: completing
                    }
                }
            );

            setMilestones((previous) =>
                previous.map((item) =>
                    item.id === milestone.id
                        ? updatedMilestone
                        : item
                )
            );

            if (completing) {
                setCelebration({
                    open: true,
                    title: milestone.title
                });
            }

        } catch (error) {
            console.error("Milestone completion error:", error);
            setRequestError(
                error.message || "Unable to update milestone."
            );
        }
    };

    const isOverdue = (milestone) =>
        !milestone.completed &&
        milestone.dueDate &&
        milestone.dueDate < new Date().toISOString().slice(0, 10);

    const projectStartDate = (
        project?.start_date || project?.startDate
    )?.toString().slice(0, 10);

    const projectEndDate = (
        project?.end_date || project?.endDate
    )?.toString().slice(0, 10);

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">

                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                        Project Milestones
                    </h2>

                    <p className="text-sm text-zinc-500 mt-1">
                        Track important project achievements
                    </p>
                </div>

                <button
                    onClick={() => {
                        setEditingId(null);
                        setForm({
                            title: "",
                            description: "",
                            dueDate: ""
                        });
                        setAiError("");
                        setAiSuccess("");
                        setRequestError("");
                        setShowForm(true);
                    }}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium"
                >
                    <Plus size={17} />
                    Add Milestone
                </button>

            </div>

            {/* Success Message */}
            {aiSuccess && (
                <div className="mb-5 p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400 text-sm">
                    {aiSuccess}
                </div>
            )}

            {/* Request Error */}
            {requestError && (
                <div className="mb-5 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400 text-sm">
                    {requestError}
                </div>
            )}

            {/* Progress */}
            <div className="mb-7">

                <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-600 dark:text-zinc-400">
                        Overall Progress
                    </span>

                    <span className="font-semibold text-violet-600">
                        {progress}%
                    </span>
                </div>

                <div className="h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-violet-600 rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <p className="text-xs text-zinc-500 mt-2">
                    {completedCount} of {milestones.length} milestones completed
                </p>

            </div>

            {/* Create/Edit Form */}
            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="mb-6 p-4 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl space-y-4"
                >

                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-zinc-900 dark:text-white">
                            {editingId ? "Edit Milestone" : "New Milestone"}
                        </h3>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                        >
                            <X size={19} />
                        </button>
                    </div>

                    {/* Gemini AI Generator */}
                    {!editingId && (
                        <div className="p-4 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/20 space-y-3">

                            <div className="flex items-center gap-2">
                                <Sparkles
                                    size={19}
                                    className="text-violet-600"
                                />

                                <h4 className="font-semibold text-sm text-violet-700 dark:text-violet-300">
                                    Generate with Gemini AI
                                </h4>
                            </div>

                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                Let Gemini create project milestones using your project details and timeline.
                            </p>

                            <button
                                type="button"
                                onClick={handleGenerateWithAI}
                                disabled={generating || saving}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition"
                            >
                                {generating ? (
                                    <>
                                        <LoaderCircle
                                            size={17}
                                            className="animate-spin"
                                        />
                                        Generating and saving...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={17} />
                                        Generate Milestones with AI
                                    </>
                                )}
                            </button>

                            {aiError && (
                                <p className="text-xs text-red-600 dark:text-red-400">
                                    {aiError}
                                </p>
                            )}

                        </div>
                    )}

                    {/* Manual form */}
                    <input
                        required
                        maxLength={120}
                        placeholder="Milestone title"
                        value={form.title}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                title: e.target.value
                            })
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500"
                    />

                    <textarea
                        rows={3}
                        maxLength={2000}
                        placeholder="Description (optional)"
                        value={form.description}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                description: e.target.value
                            })
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                    />

                    <div>
                        <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                            Target Date
                        </label>

                        <input
                            required
                            type="date"
                            min={projectStartDate || undefined}
                            max={projectEndDate || undefined}
                            value={form.dueDate}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    dueDate: e.target.value
                                })
                            }
                            className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white outline-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2">

                        <button
                            type="button"
                            onClick={resetForm}
                            disabled={saving}
                            className="px-4 py-2 rounded-lg text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving || generating}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium"
                        >
                            {saving && (
                                <LoaderCircle size={15} className="animate-spin" />
                            )}

                            {editingId ? "Update" : "Create Milestone"}
                        </button>

                    </div>

                </form>
            )}

            {/* Milestone List */}
            <div className="space-y-3">

                {loading ? (
                    <div className="py-10 text-center">
                        <LoaderCircle
                            size={28}
                            className="mx-auto animate-spin text-violet-600 mb-3"
                        />

                        <p className="text-sm text-zinc-500">
                            Loading milestones from database...
                        </p>
                    </div>

                ) : milestones.length === 0 ? (
                    <div className="py-10 text-center">

                        <CalendarDays
                            size={35}
                            className="mx-auto text-zinc-400 mb-3"
                        />

                        <h3 className="font-medium text-zinc-700 dark:text-zinc-200">
                            No milestones yet
                        </h3>

                        <p className="text-sm text-zinc-500 mt-1">
                            Add your first milestone to track progress.
                        </p>

                    </div>

                ) : (
                    milestones.map((milestone) => (
                        <div
                            key={milestone.id}
                            className="flex items-start gap-3 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-800 transition"
                        >

                            <button
                                onClick={() => toggleComplete(milestone)}
                                title={
                                    milestone.completed
                                        ? "Mark incomplete"
                                        : "Mark completed"
                                }
                                className={`mt-0.5 shrink-0 ${
                                    milestone.completed
                                        ? "text-green-500"
                                        : "text-zinc-400 hover:text-violet-600"
                                }`}
                            >
                                {milestone.completed
                                    ? <Check size={21} />
                                    : <Circle size={21} />
                                }
                            </button>

                            <div className="flex-1 min-w-0">

                                <h3
                                    className={`font-medium text-sm ${
                                        milestone.completed
                                            ? "line-through text-zinc-400"
                                            : "text-zinc-900 dark:text-white"
                                    }`}
                                >
                                    {milestone.title}
                                </h3>

                                {milestone.description && (
                                    <p className="text-xs text-zinc-500 mt-1">
                                        {milestone.description}
                                    </p>
                                )}

                                {milestone.dueDate && (
                                    <div
                                        className={`flex items-center gap-1.5 mt-2 text-xs ${
                                            isOverdue(milestone)
                                                ? "text-red-500"
                                                : "text-zinc-500"
                                        }`}
                                    >
                                        <CalendarDays size={13} />

                                        {isOverdue(milestone)
                                            ? "Overdue · "
                                            : "Due · "
                                        }

                                        {new Date(
                                            `${milestone.dueDate}T00:00:00`
                                        ).toLocaleDateString()}
                                    </div>
                                )}

                                {milestone.completed && (
                                    <span className="inline-block mt-2 text-xs text-green-600 dark:text-green-400">
                                        Completed
                                    </span>
                                )}

                            </div>

                            <div className="flex items-center gap-2">

                                <button
                                    onClick={() => handleEdit(milestone)}
                                    title="Edit milestone"
                                    className="p-2 text-zinc-400 hover:text-violet-600"
                                >
                                    <Pencil size={15} />
                                </button>

                                <button
                                    onClick={() => handleDelete(milestone.id)}
                                    title="Delete milestone"
                                    className="p-2 text-zinc-400 hover:text-red-500"
                                >
                                    <Trash2 size={15} />
                                </button>

                            </div>

                        </div>
                    ))
                )}

            </div>

            {/* Celebration */}
            <MilestoneCelebration
                open={celebration.open}
                milestoneTitle={celebration.title}
                onClose={() =>
                    setCelebration({
                        open: false,
                        title: ""
                    })
                }
            />

        </div>
    );
};

export default MilestoneSection;
