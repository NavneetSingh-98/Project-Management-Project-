
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    CalendarDays,
    CheckCircle2,
    CircleDot,
    Clock3,
    AlertCircle,
    ArrowRight,
    Loader2,
    RefreshCw
} from "lucide-react";

import { api } from "../api";

const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getDaysRemaining = (dueDate) => {
    if (!dueDate) return null;

    const today = new Date(`${getToday()}T00:00:00`);
    const due = new Date(`${dueDate}T00:00:00`);

    return Math.round((due - today) / (1000 * 60 * 60 * 24));
};

const formatDueDate = (dueDate) => {
    if (!dueDate) return "No due date";

    return new Date(`${dueDate}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
};

const getDueLabel = (dueDate) => {
    const days = getDaysRemaining(dueDate);

    if (days === null) return "No due date";
    if (days < 0) return `${Math.abs(days)} days overdue`;
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";

    return `Due in ${days} days`;
};

const MilestoneDashboard = ({ projects = [] }) => {
    const [milestones, setMilestones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    // Fetch milestones from MongoDB through Spring Boot
    useEffect(() => {
        let cancelled = false;

        const fetchMilestones = async () => {
            if (!projects.length) {
                setMilestones([]);
                setLoading(false);
                setError("");
                return;
            }

            setLoading(true);
            setError("");

            try {
                const results = await Promise.allSettled(
                    projects.map(async (project) => {
                        const projectId = project.id || project._id;

                        if (!projectId) return [];

                        const data = await api(
                            `/projects/${encodeURIComponent(projectId)}/milestones`
                        );

                        const projectMilestones = Array.isArray(data)
                            ? data
                            : data?.milestones || [];

                        return projectMilestones.map((milestone) => ({
                            ...milestone,
                            projectId,
                            projectName: project.name || "Untitled Project"
                        }));
                    })
                );

                if (cancelled) return;

                const successfulResults = results.filter(
                    (result) => result.status === "fulfilled"
                );

                const failedResults = results.filter(
                    (result) => result.status === "rejected"
                );

                const allMilestones = successfulResults.flatMap(
                    (result) => result.value
                );

                setMilestones(allMilestones);

                if (
                    failedResults.length > 0 &&
                    successfulResults.length === 0
                ) {
                    setError("Unable to load milestones. Please try again.");
                } else if (failedResults.length > 0) {
                    console.error(
                        "Some project milestones could not be loaded."
                    );
                }
            } catch (err) {
                console.error("Milestone loading error:", err);

                if (!cancelled) {
                    setError("Unable to load milestones. Please try again.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchMilestones();

        return () => {
            cancelled = true;
        };
    }, [projects, retryCount]);

    const today = getToday();

    const completed = milestones.filter(
        (item) => item.completed
    ).length;

    const overdue = milestones.filter(
        (item) =>
            !item.completed &&
            item.dueDate &&
            item.dueDate < today
    ).length;

    // Upcoming milestones: not completed, not overdue
    const upcomingMilestones = useMemo(() => {
        return milestones
            .filter(
                (item) =>
                    !item.completed &&
                    item.dueDate &&
                    item.dueDate >= today
            )
            .sort((a, b) =>
                a.dueDate.localeCompare(b.dueDate)
            )
            .slice(0, 5);
    }, [milestones, today]);

    // Retry API request
    const handleRetry = () => {
        setRetryCount((prev) => prev + 1);
    };

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                        Upcoming Milestones
                    </h2>

                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                        Stay on track with your project deadlines
                    </p>
                </div>

                <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-500/10">
                    <CalendarDays
                        className="text-violet-600 dark:text-violet-400"
                        size={22}
                    />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                    <p className="text-xs text-zinc-500">Total</p>

                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white mt-1">
                        {milestones.length}
                    </h3>
                </div>

                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-500/10">
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                        Upcoming
                    </p>

                    <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                        {milestones.filter(
                            (item) =>
                                !item.completed &&
                                item.dueDate &&
                                item.dueDate >= today
                        ).length}
                    </h3>
                </div>

                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10">
                    <p className="text-xs text-red-600 dark:text-red-400">
                        Overdue
                    </p>

                    <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mt-1">
                        {overdue}
                    </h3>
                </div>

                <div className="p-3 rounded-xl bg-green-50 dark:bg-green-500/10">
                    <p className="text-xs text-green-600 dark:text-green-400">
                        Completed
                    </p>

                    <h3 className="text-xl font-bold text-green-600 dark:text-green-400 mt-1">
                        {completed}
                    </h3>
                </div>

            </div>

            {/* Loading */}
            {loading && (
                <div className="py-10 flex flex-col items-center justify-center">
                    <Loader2
                        size={28}
                        className="animate-spin text-violet-600 mb-3"
                    />

                    <p className="text-sm text-zinc-500">
                        Loading milestones...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="py-8 text-center">
                    <AlertCircle
                        size={30}
                        className="mx-auto text-red-500 mb-3"
                    />

                    <p className="text-sm text-red-500">
                        {error}
                    </p>

                    <button
                        onClick={handleRetry}
                        className="mt-3 inline-flex items-center gap-2 text-sm text-violet-600 hover:text-violet-700"
                    >
                        <RefreshCw size={14} />
                        Try again
                    </button>
                </div>
            )}

            {/* Upcoming List */}
            {!loading && !error && (
                <div className="space-y-3">

                    {upcomingMilestones.length === 0 ? (
                        <div className="py-8 text-center">
                            <CheckCircle2
                                size={34}
                                className="mx-auto text-green-500 mb-3"
                            />

                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                                You're all caught up!
                            </p>

                            <p className="text-xs text-zinc-500 mt-1">
                                No upcoming milestones right now.
                            </p>
                        </div>
                    ) : (
                        upcomingMilestones.map((item) => {
                            const days = getDaysRemaining(item.dueDate);

                            return (
                                <Link
                                    key={`${item.projectId}-${item.id || item._id}`}
                                    to={`/projectsDetail?id=${item.projectId}&tab=milestones`}
                                    className="flex items-start gap-3 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition group"
                                >
                                    <div className="mt-0.5 text-violet-500">
                                        <CircleDot size={19} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                                            {item.title}
                                        </p>

                                        <p className="text-xs text-zinc-500 mt-1 truncate">
                                            {item.projectName}
                                        </p>

                                        <div className="flex flex-wrap items-center gap-2 mt-2">
                                            <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                                                <CalendarDays size={13} />
                                                {formatDueDate(item.dueDate)}
                                            </span>

                                            <span
                                                className={`inline-flex items-center gap-1 text-xs font-medium ${
                                                    days === 0
                                                        ? "text-amber-600"
                                                        : days <= 3
                                                            ? "text-orange-500"
                                                            : "text-green-600"
                                                }`}
                                            >
                                                <Clock3 size={13} />
                                                {getDueLabel(item.dueDate)}
                                            </span>
                                        </div>
                                    </div>

                                    <ArrowRight
                                        size={17}
                                        className="text-zinc-400 group-hover:text-violet-600 transition mt-1 shrink-0"
                                    />
                                </Link>
                            );
                        })
                    )}

                </div>
            )}

            {/* Overdue Notice */}
            {!loading && !error && overdue > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center gap-2">
                    <AlertCircle
                        size={17}
                        className="text-red-500 shrink-0"
                    />

                    <p className="text-xs text-red-600 dark:text-red-400">
                        You have {overdue} overdue milestone{overdue > 1 ? "s" : ""}. Review your project deadlines.
                    </p>
                </div>
            )}

            {/* Footer */}
            {!loading && !error && upcomingMilestones.length > 0 && (
                <p className="text-center text-xs text-zinc-500 mt-4">
                    Showing {upcomingMilestones.length} of{" "}
                    {milestones.filter(
                        (item) =>
                            !item.completed &&
                            item.dueDate &&
                            item.dueDate >= today
                    ).length} upcoming milestones
                </p>
            )}

        </div>
    );
};

export default MilestoneDashboard;
