
import { Plus } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";

import StatsGrid from "../components/StatsGrid";
import ProjectOverview from "../components/ProjectOverview";
import RecentActivity from "../components/RecentActivity";
import TasksSummary from "../components/TasksSummary";
import CreateProjectDialog from "../components/CreateProjectDialog";

const Dashboard = () => {
    const user = useSelector((state) => state.workspace.user);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    return (
        <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-6 space-y-6 sm:space-y-8">

            {/* Dashboard Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div className="min-w-0 space-y-1">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-gray-900 dark:text-white break-words">
                        Welcome back, {user?.name || "User"}
                    </h1>

                    <p className="text-sm sm:text-base text-gray-500 dark:text-zinc-400">
                        Here's what's happening with your projects today
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsDialogOpen(true)}
                    className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:opacity-90 active:scale-[0.98] transition"
                >
                    <Plus size={18} />
                    New Project
                </button>

            </div>

            {/* Create Project Dialog */}
            <CreateProjectDialog
                isDialogOpen={isDialogOpen}
                setIsDialogOpen={setIsDialogOpen}
            />

            {/* Statistics */}
            <section className="w-full min-w-0">
                <StatsGrid />
            </section>

            {/* Main Dashboard Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">

                {/* Projects and Activity */}
                <div className="min-w-0 lg:col-span-2 space-y-5 sm:space-y-8">

                    <section className="min-w-0">
                        <ProjectOverview />
                    </section>

                    <section className="min-w-0">
                        <RecentActivity />
                    </section>

                </div>

                {/* Tasks Summary */}
                <aside className="min-w-0">
                    <TasksSummary />
                </aside>

            </div>

        </div>
    );
};

export default Dashboard;
