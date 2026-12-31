
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
    Plus,
    Search,
    FolderOpen,
    Star
} from "lucide-react";

import ProjectCard from "../components/ProjectCard";
import CreateProjectDialog from "../components/CreateProjectDialog";

import {
    getFavoriteProjects,
    addFavoriteProject,
    removeFavoriteProject
} from "../api";

const selectClass =
    "px-3 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500 dark:[color-scheme:dark] [&>option]:bg-white dark:[&>option]:bg-zinc-900";

export default function Projects() {

    const projects = useSelector(
        (state) => state?.workspace?.currentWorkspace?.projects || []
    );

    const [filteredProjects, setFilteredProjects] = useState([]);
    const [searchParams] = useSearchParams();

    const query = searchParams.get("q") || "";

    const [searchTerm, setSearchTerm] = useState(query);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const [favorites, setFavorites] = useState([]);
    const [favoritesLoading, setFavoritesLoading] = useState(true);
    const [pendingFavorites, setPendingFavorites] = useState([]);

    const [activeTab, setActiveTab] = useState("ALL");

    const [filters, setFilters] = useState({
        status: "ALL",
        priority: "ALL",
    });

    // ==========================================
    // SYNC URL SEARCH QUERY
    // ==========================================

    useEffect(() => {
        setSearchTerm(query);
    }, [query]);


    // ==========================================
    // LOAD FAVORITES FROM MONGODB
    // ==========================================

    useEffect(() => {
        let cancelled = false;

        const loadFavorites = async () => {
            try {
                const data = await getFavoriteProjects();

                if (!cancelled) {
                    setFavorites(
                        Array.isArray(data)
                            ? data.map(String)
                            : []
                    );
                }

            } catch (error) {
                console.error("Failed to load favorites:", error);

                if (!cancelled) {
                    toast.error("Unable to load favorite projects");
                }

            } finally {
                if (!cancelled) {
                    setFavoritesLoading(false);
                }
            }
        };

        loadFavorites();

        return () => {
            cancelled = true;
        };

    }, []);


    // ==========================================
    // ADD / REMOVE FAVORITE
    // ==========================================

    const toggleFavorite = async (projectId) => {

        const id = String(projectId);

        if (pendingFavorites.includes(id)) return;

        const wasFavorite = favorites.includes(id);

        setPendingFavorites((previous) => [
            ...previous,
            id
        ]);

        // Optimistic UI update
        setFavorites((previous) =>
            wasFavorite
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );

        try {

            if (wasFavorite) {
                await removeFavoriteProject(id);
                toast.success("Removed from favorites");

            } else {
                await addFavoriteProject(id);
                toast.success("Added to favorites");
            }

        } catch (error) {

            console.error("Favorite update failed:", error);

            // Restore previous state if request fails
            setFavorites((previous) =>
                wasFavorite
                    ? [...previous, id]
                    : previous.filter((item) => item !== id)
            );

            toast.error(
                error.message || "Unable to update favorite"
            );

        } finally {

            setPendingFavorites((previous) =>
                previous.filter((item) => item !== id)
            );
        }
    };


    // ==========================================
    // FILTER PROJECTS
    // ==========================================

    useEffect(() => {

        let filtered = [...projects];

        // Favorites filter
        if (activeTab === "FAVORITES") {
            filtered = filtered.filter((project) =>
                favorites.includes(String(project.id))
            );
        }

        // Search filter
        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase();

            filtered = filtered.filter(
                (project) =>
                    project.name?.toLowerCase().includes(search) ||
                    project.description?.toLowerCase().includes(search)
            );
        }

        // Status filter
        if (filters.status !== "ALL") {
            filtered = filtered.filter(
                (project) => project.status === filters.status
            );
        }

        // Priority filter
        if (filters.priority !== "ALL") {
            filtered = filtered.filter(
                (project) => project.priority === filters.priority
            );
        }

        // Show favorites first in All Projects
        if (activeTab === "ALL") {
            filtered.sort(
                (a, b) =>
                    Number(favorites.includes(String(b.id))) -
                    Number(favorites.includes(String(a.id)))
            );
        }

        setFilteredProjects(filtered);

    }, [
        projects,
        searchTerm,
        filters,
        favorites,
        activeTab
    ]);


    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    const clearFilters = () => {
        setSearchTerm("");

        setFilters({
            status: "ALL",
            priority: "ALL",
        });
    };


    // ==========================================
    // UI
    // ==========================================

    return (
        <div className="w-full min-w-0 space-y-6 max-w-6xl mx-auto">

            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

                <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-1">
                        Projects
                    </h1>

                    <p className="text-gray-500 dark:text-zinc-400 text-sm">
                        Manage and track your projects
                    </p>
                </div>

                <button
                    onClick={() => setIsDialogOpen(true)}
                    className="flex items-center px-5 py-2 text-sm rounded bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:opacity-90 transition cursor-pointer"
                >
                    <Plus className="size-4 mr-2" />
                    New Project
                </button>

                <CreateProjectDialog
                    isDialogOpen={isDialogOpen}
                    setIsDialogOpen={setIsDialogOpen}
                />

            </div>


            {/* All Projects / Favorites */}
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-zinc-800">

                <button
                    onClick={() => setActiveTab("ALL")}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${
                        activeTab === "ALL"
                            ? "border-blue-500 text-blue-600 dark:text-blue-400"
                            : "border-transparent text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white"
                    }`}
                >
                    <FolderOpen size={16} />

                    All Projects

                    <span className="text-xs">
                        ({projects.length})
                    </span>
                </button>


                <button
                    onClick={() => setActiveTab("FAVORITES")}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${
                        activeTab === "FAVORITES"
                            ? "border-amber-500 text-amber-600 dark:text-amber-400"
                            : "border-transparent text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white"
                    }`}
                >
                    <Star
                        size={16}
                        className={
                            activeTab === "FAVORITES"
                                ? "fill-amber-400"
                                : ""
                        }
                    />

                    Favorites

                    <span className="text-xs">
                        ({favorites.length})
                    </span>
                </button>

            </div>


            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row flex-wrap gap-3">

                <div className="relative w-full md:flex-1 md:min-w-[220px] md:max-w-sm">

                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-zinc-400 w-4 h-4" />

                    <input
                        onChange={(e) => setSearchTerm(e.target.value)}
                        value={searchTerm}
                        className="w-full pl-10 text-sm pr-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 focus:border-blue-500 outline-none"
                        placeholder="Search projects..."
                    />

                </div>


                <select
                    value={filters.status}
                    onChange={(e) =>
                        setFilters({
                            ...filters,
                            status: e.target.value
                        })
                    }
                    className={selectClass}
                >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="PLANNING">Planning</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>


                <select
                    value={filters.priority}
                    onChange={(e) =>
                        setFilters({
                            ...filters,
                            priority: e.target.value
                        })
                    }
                    className={selectClass}
                >
                    <option value="ALL">All Priority</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                </select>


                {(searchTerm ||
                    filters.status !== "ALL" ||
                    filters.priority !== "ALL") && (

                    <button
                        onClick={clearFilters}
                        className="text-sm text-blue-600 dark:text-blue-400 hover:underline px-2"
                    >
                        Clear filters
                    </button>

                )}

            </div>


            {/* Project Count */}
            <div className="flex items-center justify-between">

                <p className="text-sm text-gray-500 dark:text-zinc-400">
                    Showing {filteredProjects.length} projects
                </p>

            </div>


            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">

                {favoritesLoading ? (

                    <div className="col-span-full text-center py-12 text-gray-500">
                        Loading favorites...
                    </div>

                ) : filteredProjects.length === 0 ? (

                    <div className="col-span-full text-center py-12 sm:py-16">

                        <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 bg-gray-200 dark:bg-zinc-800 rounded-full flex items-center justify-center">

                            {activeTab === "FAVORITES" ? (
                                <Star className="w-10 h-10 text-amber-400" />
                            ) : (
                                <FolderOpen className="w-12 h-12 text-gray-400 dark:text-zinc-500" />
                            )}

                        </div>


                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {activeTab === "FAVORITES"
                                ? "No favorite projects"
                                : "No projects found"}
                        </h3>


                        <p className="text-gray-500 dark:text-zinc-400 mb-6 text-sm">
                            {activeTab === "FAVORITES"
                                ? "Click the star icon on a project to add it to favorites."
                                : "Try changing your search or filters."}
                        </p>


                        {activeTab === "ALL" && (

                            <button
                                onClick={() => setIsDialogOpen(true)}
                                className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded mx-auto text-sm"
                            >
                                <Plus className="size-4" />
                                Create Project
                            </button>

                        )}

                    </div>

                ) : (

                    filteredProjects.map((project) => (

                        <ProjectCard
                            key={project.id}
                            project={project}
                            isFavorite={favorites.includes(String(project.id))}
                            isFavoriteUpdating={pendingFavorites.includes(String(project.id))}
                            onToggleFavorite={toggleFavorite}
                        />

                    ))

                )}

            </div>

        </div>
    );
}
