
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Clock,
    FolderKanban,
    ArrowRight,
    Trash2
} from "lucide-react";

const STORAGE_KEY = "recentlyViewedProjects";
const MAX_PROJECTS = 5;

// Save recently viewed project
export const saveRecentlyViewedProject = (project) => {
    if (!project) return;

    const projectId = project.id || project._id;

    if (!projectId) return;

    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        const updated = [
            {
                id: projectId,
                name: project.name || "Untitled Project",
                status: project.status || "ACTIVE",
                viewedAt: new Date().toISOString()
            },
            ...saved.filter(
                (item) => item.id !== projectId
            )
        ].slice(0, MAX_PROJECTS);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(updated)
        );

        window.dispatchEvent(
            new Event("recentProjectsUpdated")
        );
    } catch (error) {
        console.error(
            "Unable to save recently viewed project:",
            error
        );
    }
};

const RecentlyViewedProjects = () => {
    const [projects, setProjects] = useState([]);

    // Load recently viewed projects
    const loadProjects = () => {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            setProjects(
                Array.isArray(saved) ? saved : []
            );
        } catch (error) {
            console.error(
                "Unable to load recent projects:",
                error
            );

            setProjects([]);
        }
    };

    useEffect(() => {
        loadProjects();

        window.addEventListener(
            "recentProjectsUpdated",
            loadProjects
        );

        return () => {
            window.removeEventListener(
                "recentProjectsUpdated",
                loadProjects
            );
        };
    }, []);

    // Clear history
    const clearProjects = () => {
        localStorage.removeItem(STORAGE_KEY);
        setProjects([]);
    };

    // Calculate time ago
    const getTimeAgo = (date) => {
        const difference = Math.floor(
            (Date.now() - new Date(date).getTime()) / 60000
        );

        if (difference < 1) return "Just now";

        if (difference < 60) {
            return `${difference} min ago`;
        }

        const hours = Math.floor(difference / 60);

        if (hours < 24) {
            return `${hours} hr ago`;
        }

        const days = Math.floor(hours / 24);

        return `${days} days ago`;
    };

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6">

            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                        Recently Viewed
                    </h2>

                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                        Quickly access your recent projects
                    </p>
                </div>

                <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-500/10">
                    <Clock
                        size={21}
                        className="text-violet-600 dark:text-violet-400"
                    />
                </div>
            </div>

            {/* Project List */}
            {projects.length === 0 ? (
                <div className="py-8 text-center">
                    <FolderKanban
                        size={34}
                        className="mx-auto text-zinc-400 mb-3"
                    />

                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                        No recently viewed projects
                    </p>

                    <p className="text-xs text-zinc-500 mt-1">
                        Open a project and it will appear here.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {projects.map((project) => (
                        <Link
                            key={project.id}
                            to={`/projectsDetail?id=${encodeURIComponent(project.id)}`}
                            className="flex items-center gap-3 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition group"
                        >
                            <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-500/10">
                                <FolderKanban
                                    size={19}
                                    className="text-violet-600 dark:text-violet-400"
                                />
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                                    {project.name}
                                </p>

                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-zinc-500">
                                        {project.status}
                                    </span>

                                    <span className="text-xs text-zinc-400">
                                        •
                                    </span>

                                    <span className="text-xs text-zinc-500">
                                        {getTimeAgo(project.viewedAt)}
                                    </span>
                                </div>
                            </div>

                            <ArrowRight
                                size={17}
                                className="text-zinc-400 group-hover:text-violet-600 transition"
                            />
                        </Link>
                    ))}
                </div>
            )}

            {/* Footer */}
            {projects.length > 0 && (
                <button
                    onClick={clearProjects}
                    className="mt-4 flex items-center justify-center gap-2 w-full text-xs text-zinc-500 hover:text-red-500 transition"
                >
                    <Trash2 size={14} />
                    Clear history
                </button>
            )}
        </div>
    );
};

export default RecentlyViewedProjects;
