
import { Link } from "react-router-dom";
import { Star } from "lucide-react";

const statusColors = {
    PLANNING: "bg-gray-200 dark:bg-zinc-600 text-gray-900 dark:text-zinc-200",
    ACTIVE: "bg-emerald-200 dark:bg-emerald-500 text-emerald-900 dark:text-emerald-900",
    ON_HOLD: "bg-amber-200 dark:bg-amber-500 text-amber-900 dark:text-amber-900",
    COMPLETED: "bg-blue-200 dark:bg-blue-500 text-blue-900 dark:text-blue-900",
    CANCELLED: "bg-red-200 dark:bg-red-500 text-red-900 dark:text-red-900",
};

const ProjectCard = ({
    project,
    isFavorite = false,
    isFavoriteUpdating = false,
    onToggleFavorite,
}) => {
    return (
        <div className="relative bg-white dark:bg-zinc-950 dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-gray-300 dark:border-zinc-700 rounded-lg p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-blue-400 dark:hover:border-blue-500 group">

            {/* Favorite Button */}
            <button
                type="button"
                disabled={isFavoriteUpdating}
                onClick={() => onToggleFavorite?.(project.id)}
                title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                className="absolute top-4 right-4 z-10 p-2 rounded-full hover:bg-amber-100 dark:hover:bg-zinc-700 disabled:opacity-50"
            >
                <Star
                    size={20}
                    className={
                        isFavorite
                            ? "fill-amber-400 text-amber-500"
                            : "text-gray-400 hover:text-amber-500"
                    }
                />
            </button>

            <Link
                to={`/projectsDetail?id=${project.id}&tab=tasks`}
                className="block"
            >
                {/* Header */}
                <div className="flex items-start justify-between mb-3 pr-8">
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-zinc-200 mb-1 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {project.name}
                        </h3>

                        <p className="text-gray-700 dark:text-zinc-300 text-sm line-clamp-2 mb-3">
                            {project.description || "No description"}
                        </p>
                    </div>
                </div>

                {/* Status and Priority */}
                <div className="flex items-center justify-between mb-4">
                    <span className={`px-2 py-0.5 rounded text-xs ${statusColors[project.status] || ""}`}>
                        {project.status?.replace("_", " ")}
                    </span>

                    <span className="text-sm text-gray-700 dark:text-zinc-300 capitalize">
                        {project.priority?.toLowerCase()} priority
                    </span>
                </div>

                {/* Progress */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-700 dark:text-zinc-300">
                            Progress
                        </span>

                        <span className="text-gray-700 dark:text-zinc-300">
                            {project.progress || 0}%
                        </span>
                    </div>

                    <div className="w-full bg-gray-200 dark:bg-zinc-800 h-1.5 rounded">
                        <div
                            className="h-1.5 rounded bg-blue-500"
                            style={{ width: `${project.progress || 0}%` }}
                        />
                    </div>
                </div>
            </Link>
        </div>
    );
};

export default ProjectCard;
