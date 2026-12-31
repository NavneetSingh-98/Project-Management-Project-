
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";

import {
    Plus,
    Search,
    FolderOpen
} from "lucide-react";

import ProjectCard from "../components/ProjectCard";
import CreateProjectDialog from "../components/CreateProjectDialog";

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

    const [filters, setFilters] = useState({
        status: "ALL",
        priority: "ALL",
    });

    // Sync URL search query
    useEffect(() => {
        setSearchTerm(query);
    }, [query]);

    // Filter Projects
    useEffect(() => {

        let filtered = [...projects];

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

        setFilteredProjects(filtered);

    }, [projects, searchTerm, filters]);

    // Clear Filters
    const clearFilters = () => {
        setSearchTerm("");

        setFilters({
            status: "ALL",
            priority: "ALL",
        });
    };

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

            {/* All Projects */}
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-zinc-800">

                <div className="flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 border-blue-500 text-blue-600 dark:text-blue-400">

                    <FolderOpen size={16} />

                    All Projects

                    <span className="text-xs">
                        ({projects.length})
                    </span>

                </div>

            </div>

            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row flex-wrap gap-3">

                {/* Search */}
                <div className="relative w-full md:flex-1 md:min-w-[220px] md:max-w-sm">

                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-zinc-400 w-4 h-4" />

                    <input
                        onChange={(e) => setSearchTerm(e.target.value)}
                        value={searchTerm}
                        className="w-full pl-10 text-sm pr-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 focus:border-blue-500 outline-none"
                        placeholder="Search projects..."
                    />

                </div>

                {/* Status Filter */}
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

                {/* Priority Filter */}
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

                {/* Clear Filters */}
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

                {filteredProjects.length === 0 ? (

                    <div className="col-span-full text-center py-12 sm:py-16">

                        <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 bg-gray-200 dark:bg-zinc-800 rounded-full flex items-center justify-center">

                            <FolderOpen className="w-12 h-12 text-gray-400 dark:text-zinc-500" />

                        </div>

                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {projects.length === 0
                                ? "No projects yet"
                                : "No projects found"}
                        </h3>

                        <p className="text-gray-500 dark:text-zinc-400 mb-6 text-sm">
                            {projects.length === 0
                                ? "Create your first project to get started."
                                : "Try changing your search or filters."}
                        </p>

                        {projects.length === 0 && (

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
                        />

                    ))

                )}

            </div>

        </div>
    );
}
