
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Calendar,
    UsersIcon,
    FolderOpen,
    Star
} from "lucide-react";
import { format } from "date-fns";
import { useSelector } from "react-redux";
import CreateProjectDialog from "./CreateProjectDialog";

const FAVORITES_KEY = "favoriteProjects";

const ProjectOverview = () => {
    const statusColors = {
        PLANNING: "bg-zinc-200 text-zinc-800 dark:bg-zinc-600 dark:text-zinc-200",
        ACTIVE: "bg-emerald-200 text-emerald-800 dark:bg-emerald-500 dark:text-emerald-900",
        ON_HOLD: "bg-amber-200 text-amber-800 dark:bg-amber-500 dark:text-amber-900",
        COMPLETED: "bg-blue-200 text-blue-800 dark:bg-blue-500 dark:text-blue-900",
        CANCELLED: "bg-red-200 text-red-800 dark:bg-red-500 dark:text-red-900"
    };

    const priorityColors = {
        LOW: "border-zinc-300 text-zinc-600 dark:border-zinc-600 dark:text-zinc-400",
        MEDIUM: "border-amber-300 text-amber-700 dark:border-amber-500 dark:text-amber-400",
        HIGH: "border-green-300 text-green-700 dark:border-green-500 dark:text-green-400",
    };

    const currentWorkspace = useSelector(
        (state) => state?.workspace?.currentWorkspace || null
    );

    const user = useSelector((state) => state?.workspace?.user);

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [projects, setProjects] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [showFavorites, setShowFavorites] = useState(false);

    const storageKey = `${FAVORITES_KEY}_${user?.id || user?._id || "guest"}`;

    useEffect(() => {
        setProjects(currentWorkspace?.projects || []);
    }, [currentWorkspace]);

    // Load favorites
    useEffect(() => {
        try {
            const saved = localStorage.getItem(storageKey);
            setFavorites(saved ? JSON.parse(saved) : []);
        } catch (error) {
            console.error("Unable to load favorite projects:", error);
            setFavorites([]);
        }
    }, [storageKey]);

    // Save favorites
    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(favorites));
        } catch (error) {
            console.error("Unable to save favorite projects:", error);
        }
    }, [favorites, storageKey]);

    const isFavorite = (projectId) =>
        favorites.includes(String(projectId));

    const toggleFavorite = (e, projectId) => {
        e.preventDefault();
        e.stopPropagation();

        const id = String(projectId);

        setFavorites((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );
    };

    const favoriteProjects = projects.filter((project) =>
        isFavorite(project.id)
    );

    const displayedProjects = showFavorites
        ? favoriteProjects
        : projects;

    const sortedProjects = [...displayedProjects].sort((a, b) => {
        return Number(isFavorite(b.id)) - Number(isFavorite(a.id));
    });

    if (!currentWorkspace) return null;

    return (
        <div className="w-full min-w-0 bg-white dark:bg-zinc-950 dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-200 rounded-lg overflow-hidden">

            {/* Header */}
            <div className="border-b border-zinc-200 dark:border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                <div>
                    <h2 className="text-md text-zinc-800 dark:text-zinc-300">
                        Project Overview
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">
                        {favoriteProjects.length} favorite projects
                    </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">

                    <button
                        type="button"
                        onClick={() => setShowFavorites(!showFavorites)}
                        className={`text-xs px-3 py-2 rounded-md border transition ${
                            showFavorites
                                ? "bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-400"
                                : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
                        }`}
                    >
                        <Star size={13} className="inline mr-1" />
                        {showFavorites ? "All Projects" : "Favorites"}
                    </button>

                    <Link
                        to="/projects"
                        className="text-sm text-zinc-600 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300 flex items-center whitespace-nowrap"
                    >
                        View all
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                </div>
            </div>

            {/* Project List */}
            <div>
                {sortedProjects.length === 0 ? (
                    <div className="p-8 sm:p-12 text-center">

                        <div className="w-16 h-16 mx-auto mb-4 bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-500 rounded-full flex items-center justify-center">
                            {showFavorites ? (
                                <Star size={30} />
                            ) : (
                                <FolderOpen size={32} />
                            )}
                        </div>

                        <p className="text-zinc-700 dark:text-zinc-300">
                            {showFavorites
                                ? "No favorite projects yet"
                                : "No projects yet"}
                        </p>

                        <p className="text-sm text-zinc-500 mt-1">
                            {showFavorites
                                ? "Click the star on a project to add it to favorites."
                                : "Create your first project to get started."}
                        </p>

                        {!showFavorites && (
                            <button
                                onClick={() => setIsDialogOpen(true)}
                                className="mt-4 px-4 py-2 text-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded hover:opacity-90 transition"
                            >
                                Create your First Project
                            </button>
                        )}

                        <CreateProjectDialog
                            isDialogOpen={isDialogOpen}
                            setIsDialogOpen={setIsDialogOpen}
                        />
                    </div>
                ) : (
                    <div className="divide-y divide-zinc-200 dark:divide-zinc-800">

                        {sortedProjects.slice(0, 5).map((project) => (
                            <Link
                                key={project.id}
                                to={`/projectsDetail?id=${project.id}&tab=tasks`}
                                className="block p-4 sm:p-6 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-3 mb-3">

                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-zinc-800 dark:text-zinc-300 mb-1 break-words">
                                            {project.name}
                                        </h3>

                                        <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                                            {project.description || "No description"}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">

                                        {/* Favorite Button */}
                                        <button
                                            type="button"
                                            title={
                                                isFavorite(project.id)
                                                    ? "Remove from favorites"
                                                    : "Add to favorites"
                                            }
                                            aria-label={
                                                isFavorite(project.id)
                                                    ? "Remove from favorites"
                                                    : "Add to favorites"
                                            }
                                            aria-pressed={isFavorite(project.id)}
                                            onClick={(e) =>
                                                toggleFavorite(e, project.id)
                                            }
                                            className="p-2 rounded-full hover:bg-amber-100 dark:hover:bg-amber-500/10 transition"
                                        >
                                            <Star
                                                size={17}
                                                className={
                                                    isFavorite(project.id)
                                                        ? "fill-amber-400 text-amber-500"
                                                        : "text-zinc-400 hover:text-amber-500"
                                                }
                                            />
                                        </button>

                                        <span className={`text-xs px-2 py-1 rounded whitespace-nowrap ${
                                            statusColors[project.status] || statusColors.PLANNING
                                        }`}>
                                            {(project.status || "PLANNING")
                                                .replace("_", " ")
                                                .replace(/\b\w/g, c => c.toUpperCase())}
                                        </span>

                                        <div
                                            className={`w-2 h-2 rounded-full border-2 ${
                                                priorityColors[project.priority] || priorityColors.MEDIUM
                                            }`}
                                        />
                                    </div>
                                </div>

                                {/* Project Information */}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500 mb-3">

                                    {project.members?.length > 0 && (
                                        <div className="flex items-center gap-1">
                                            <UsersIcon className="w-3 h-3" />
                                            {project.members.length} members
                                        </div>
                                    )}

                                    {project.end_date && (
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {format(
                                                new Date(project.end_date),
                                                "MMM d, yyyy"
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Progress */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-zinc-500">
                                            Progress
                                        </span>

                                        <span className="text-zinc-600 dark:text-zinc-400">
                                            {project.progress || 0}%
                                        </span>
                                    </div>

                                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded h-1.5">
                                        <div
                                            className="h-1.5 bg-blue-500 rounded transition-all duration-300"
                                            style={{
                                                width: `${Math.min(100, Math.max(0, Number(project.progress) || 0))}%`
                                            }}
                                        />
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProjectOverview;
