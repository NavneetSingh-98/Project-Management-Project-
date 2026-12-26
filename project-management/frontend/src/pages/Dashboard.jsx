import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import StatsGrid from '../components/StatsGrid'
import ProjectOverview from '../components/ProjectOverview'
import RecentActivity from '../components/RecentActivity'
import TasksSummary from '../components/TasksSummary'
import CreateProjectDialog from '../components/CreateProjectDialog'

const Dashboard = () => {

    const user = useSelector((state) => state.workspace.user)
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    return (
        <div className='w-full min-w-0 max-w-6xl mx-auto space-y-6'>
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-1 break-words"> Welcome back, {user?.name || 'User'} </h1>
                    <p className="text-gray-500 dark:text-zinc-400 text-sm"> Here's what's happening with your projects today </p>
                </div>

                <button onClick={() => setIsDialogOpen(true)} className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 px-5 py-2 text-sm rounded bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:opacity-90 transition" >
                    <Plus size={16} /> New Project
                </button>

                <CreateProjectDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />
            </div>

            <StatsGrid />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                <div className="lg:col-span-2 min-w-0 space-y-6 lg:space-y-8">
                    <ProjectOverview />
                    <RecentActivity />
                </div>
                <div className="min-w-0">
                    <TasksSummary />
                </div>
            </div>
             
        </div>
    )
}

export default Dashboard