import { useState, useEffect } from "react";
import { Plus, Settings2 } from "lucide-react";
import { useSelector } from "react-redux";

import StatsGrid from "../components/StatsGrid";
import ProjectOverview from "../components/ProjectOverview";
import RecentActivity from "../components/RecentActivity";
import TasksCard from "../components/TasksCard";
import CreateProjectDialog from "../components/CreateProjectDialog";
import CustomizeDashboard from "../components/CustomizeDashboard";
import MilestoneDashboard from "../components/MilestoneDashboard";
import RecentlyViewedProjects from "../components/RecentlyViewedProjects";

// This order is also the mobile order
const defaultWidgets = [
    { id: "stats", label: "Statistics Grid", visible: true },
    { id: "tasks", label: "My Tasks", visible: true },
    { id: "milestones", label: "Milestone Overview", visible: true },
    { id: "overview", label: "Project Overview", visible: true },
    { id: "activity", label: "Recent Activity", visible: true },
];

const Dashboard = () => {
    const user = useSelector((state) => state.workspace.user);

    const projects = useSelector(
        (state) => state.workspace.currentWorkspace?.projects || []
    );

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

    const [preferences, setPreferences] = useState(defaultWidgets);

    // Load saved frontend preferences
    useEffect(() => {
        try {
            const saved = localStorage.getItem(
                `dashboardPreferences_v2_${user?.id || user?._id}`
            );

            if (saved) {
                const parsed = JSON.parse(saved);

                if (Array.isArray(parsed)) {
                    const merged = [
                        ...parsed.filter((item) =>
                            defaultWidgets.some(
                                (widget) => widget.id === item.id
                            )
                        ),
                        ...defaultWidgets.filter(
                            (widget) =>
                                !parsed.some(
                                    (item) => item.id === widget.id
                                )
                        ),
                    ];

                    setPreferences(merged);
                } else {
                    setPreferences(defaultWidgets);
                }
            } else {
                setPreferences(defaultWidgets);
            }
        } catch (error) {
            console.error(
                "Failed to load dashboard preferences:",
                error
            );
            setPreferences(defaultWidgets);
        }
    }, [user?.id, user?._id]);

    // Save preferences
    const handleSavePreferences = (updatedWidgets) => {
        setPreferences(updatedWidgets);

        try {
            localStorage.setItem(
                `dashboardPreferences_v2_${user?.id || user?._id}`,
                JSON.stringify(updatedWidgets)
            );
        } catch (error) {
            console.error(
                "Failed to save dashboard preferences:",
                error
            );
        }
    };

    // Dashboard widget components
    const widgetComponents = {
        stats: <StatsGrid />,
        overview: <ProjectOverview />,
        activity: <RecentActivity />,
        tasks: <TasksCard currentUserId={user?.id || user?._id} />,
        milestones: (
            <MilestoneDashboard
                projects={projects}
                userId={user?.id || user?._id}
            />
        ),
    };

    const visibleWidgets = preferences.filter(
        (widget) => widget.visible
    );

    const mainWidgets = visibleWidgets.filter(
        (widget) =>
            widget.id === "overview" ||
            widget.id === "activity" ||
            widget.id === "milestones"
    );

    const sideWidgets = visibleWidgets.filter(
        (widget) => widget.id === "tasks"
    );

    return (
        <div className="w-full min-w-0 max-w-6xl mx-auto space-y-6">

            {/* Dashboard Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">

                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-1 break-words">
                        Welcome back, {user?.name || "User"}
                    </h1>

                    <p className="text-gray-600 dark:text-zinc-300 text-base">
                        Here's what's happening with your projects today
                    </p>
                </div>

                {/* Dashboard Actions */}
                <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-2">

                    <button
                        onClick={() => setIsCustomizeOpen(true)}
                        className="flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                        <Settings2 size={16} />
                        Customize
                    </button>

                    <button
                        onClick={() => setIsDialogOpen(true)}
                        className="flex items-center justify-center gap-2 px-5 py-2 text-sm rounded bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:opacity-90 transition"
                    >
                        <Plus size={16} />
                        New Project
                    </button>

                </div>

                <CreateProjectDialog
                    isDialogOpen={isDialogOpen}
                    setIsDialogOpen={setIsDialogOpen}
                />

            </div>

            {/* Dashboard Customization Modal */}
            <CustomizeDashboard
                isOpen={isCustomizeOpen}
                onClose={() => setIsCustomizeOpen(false)}
                preferences={preferences}
                onSave={handleSavePreferences}
            />

            {/* Statistics Widget */}
            {visibleWidgets.some((w) => w.id === "stats") && (
                <StatsGrid />
            )}

            {/* Main Dashboard Layout: DOM order is tasks, main widgets, recently viewed */}
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_1fr] gap-6 lg:gap-8 items-start">

                {/* Tasks: first on mobile, top right on desktop */}
                {sideWidgets.length > 0 && (
                    <div className="min-w-0 lg:col-start-3 lg:row-start-1">
                        {widgetComponents.tasks}
                    </div>
                )}

                {/* Main Column */}
                <div className="min-w-0 space-y-6 lg:space-y-8 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:row-span-2">
                    {mainWidgets.map((widget) => (
                        <div key={widget.id}>
                            {widgetComponents[widget.id]}
                        </div>
                    ))}
                </div>

                <div className="min-w-0 lg:col-start-3 lg:row-start-2">
                    <RecentlyViewedProjects />
                </div>

            </div>

        </div>
    );
};

export default Dashboard;