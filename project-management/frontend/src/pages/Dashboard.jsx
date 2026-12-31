
import { useState } from "react";
import { Plus } from "lucide-react";
import { useSelector } from "react-redux";

import StatsGrid from "../components/StatsGrid";
import ProjectOverview from "../components/ProjectOverview";
import RecentActivity from "../components/RecentActivity";
import TasksCard from "../components/TasksCard";
import CreateProjectDialog from "../components/CreateProjectDialog";
import MilestoneDashboard from "../components/MilestoneDashboard";
import RecentlyViewedProjects from "../components/RecentlyViewedProjects";

const Dashboard = () => {
    const user = useSelector((state) => state.workspace.user);

    const projects = useSelector(
        (state) => state.workspace.currentWorkspace?.projects || []
    );

    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const userId = user?.id || user?._id;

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
                <div className="w-full lg:w-auto">
                    <button
                        onClick={() => setIsDialogOpen(true)}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 text-sm rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:opacity-90 transition"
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

            {/* Statistics */}
            <StatsGrid />

            {/* Main Dashboard Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_1fr] gap-6 lg:gap-8 items-start">

                {/* Tasks */}
                <div className="min-w-0 lg:col-start-3 lg:row-start-1">
                    <TasksCard currentUserId={userId} />
                </div>

                {/* Main Column */}
                <div className="min-w-0 space-y-6 lg:space-y-8 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:row-span-2">

                    <ProjectOverview />

                    <MilestoneDashboard
                        projects={projects}
                        userId={userId}
                    />

                    <RecentActivity />

                </div>

                {/* Recently Viewed Projects */}
                <div className="min-w-0 lg:col-start-3 lg:row-start-2">
                    <RecentlyViewedProjects />
                </div>

            </div>

        </div>
    );
};

export default Dashboard;
