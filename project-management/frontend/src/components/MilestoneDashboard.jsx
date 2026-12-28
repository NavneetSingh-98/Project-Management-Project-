
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, CircleDot } from "lucide-react";

import { getProjectMilestones } from "../utils/milestoneStorage";

const MilestoneDashboard = ({ projects = [], userId }) => {

    const milestones = useMemo(() => {
        return projects.flatMap((project) => {
            const projectId = project.id || project._id;

            if (!projectId) return [];

            return getProjectMilestones(userId, projectId).map(
                (milestone) => ({
                    ...milestone,
                    projectId,
                    projectName: project.name
                })
            );
        }).sort((a, b) => {
            if (a.completed !== b.completed) {
                return Number(a.completed) - Number(b.completed);
            }

            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;

            return a.dueDate.localeCompare(b.dueDate);
        });
    }, [projects, userId]);

    const completed = milestones.filter(
        (item) => item.completed
    ).length;

    const pending = milestones.length - completed;

    const isOverdue = (item) =>
        !item.completed &&
        item.dueDate &&
        item.dueDate < new Date().toLocaleDateString("en-CA");

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6">

            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                        Milestone Overview
                    </h2>

                    <p className="text-sm text-zinc-500 mt-1">
                        Track achievements across your projects
                    </p>
                </div>

                <CalendarDays className="text-violet-600" size={22} />
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-3 mb-6">

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                    <p className="text-xs text-zinc-500">Total</p>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
                        {milestones.length}
                    </h3>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                    <p className="text-xs text-zinc-500">Pending</p>
                    <h3 className="text-xl font-bold text-amber-600">
                        {pending}
                    </h3>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                    <p className="text-xs text-zinc-500">Completed</p>
                    <h3 className="text-xl font-bold text-green-600">
                        {completed}
                    </h3>
                </div>
            </div>

            {/* Milestone list */}
            <div className="space-y-3">

                {milestones.length === 0 ? (
                    <div className="py-8 text-center">
                        <CalendarDays
                            size={32}
                            className="mx-auto text-zinc-400 mb-3"
                        />

                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                            No milestones available
                        </p>

                        <p className="text-xs text-zinc-500 mt-1">
                            Create milestones inside your project details.
                        </p>
                    </div>
                ) : (
                    milestones.slice(0, 6).map((item) => (
                        <Link
                            key={`${item.projectId}-${item.id}`}
                            to={`/projectsDetail?id=${item.projectId}&tab=milestones`}
                            className="flex items-start gap-3 p-3 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                            <div className={`mt-0.5 ${
                                item.completed
                                    ? "text-green-500"
                                    : "text-violet-500"
                            }`}>
                                {item.completed
                                    ? <CheckCircle2 size={19} />
                                    : <CircleDot size={19} />}
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className={`text-sm font-medium ${
                                    item.completed
                                        ? "text-zinc-400 line-through"
                                        : "text-zinc-900 dark:text-white"
                                }`}>
                                    {item.title}
                                </p>

                                <p className="text-xs text-zinc-500 mt-1">
                                    {item.projectName}
                                </p>
                            </div>

                            <span className={`text-xs whitespace-nowrap ${
                                item.completed
                                    ? "text-green-600"
                                    : isOverdue(item)
                                        ? "text-red-500"
                                        : "text-zinc-500"
                            }`}>
                                {item.completed
                                    ? "Completed"
                                    : isOverdue(item)
                                        ? "Overdue"
                                        : item.dueDate
                                            ? new Date(
                                                `${item.dueDate}T00:00:00`
                                            ).toLocaleDateString()
                                            : "No due date"}
                            </span>
                        </Link>
                    ))
                )}
            </div>

            {milestones.length > 6 && (
                <p className="text-center text-xs text-zinc-500 mt-4">
                    Showing 6 of {milestones.length} milestones
                </p>
            )}
        </div>
    );
};

export default MilestoneDashboard;
