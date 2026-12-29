import { useState } from 'react';
import { CheckSquareIcon, ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

const statusLabels = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

const statusDots = {
    DONE: 'bg-green-500',
    IN_PROGRESS: 'bg-amber-500',
    TODO: 'bg-gray-500 dark:bg-zinc-500',
};

const TASK_LIMIT = 5;

function MyTasksSidebar() {
    const { currentWorkspace } = useSelector((state) => state.workspace);
    const [showMyTasks, setShowMyTasks] = useState(false);
    const [showAll, setShowAll] = useState(false);

    // Every task in the current workspace; finished ones go to the bottom
    const tasks = (currentWorkspace?.projects || [])
        .flatMap((project) => project.tasks || [])
        .sort((a, b) => (a.status === 'DONE') - (b.status === 'DONE'));
    const visibleTasks = showAll ? tasks : tasks.slice(0, TASK_LIMIT);

    return (
        <div className="mt-6 px-3">
            <div onClick={() => setShowMyTasks((prev) => !prev)} className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-800" >
                <div className="flex items-center gap-2">
                    <CheckSquareIcon className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
                    <h3 className="text-sm font-medium text-gray-700 dark:text-zinc-300">My Tasks</h3>
                    <span className="bg-gray-200 dark:bg-zinc-700 text-gray-700 dark:text-zinc-300 text-xs px-2 py-0.5 rounded">
                        {tasks.length}
                    </span>
                </div>
                {showMyTasks ? (
                    <ChevronDownIcon className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
                ) : (
                    <ChevronRightIcon className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
                )}
            </div>

            {showMyTasks && (
                <div className="mt-2 pl-2 space-y-1">
                    {tasks.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-gray-600 dark:text-zinc-300 text-center">
                            No tasks yet
                        </div>
                    ) : (
                        visibleTasks.map((task) => (
                            <Link key={task.id} to={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`} className="block w-full rounded-lg transition-all duration-200 text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white" >
                                <div className="flex items-center gap-2 px-3 py-2 w-full min-w-0">
                                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${statusDots[task.status] || 'bg-gray-400'}`} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium truncate">{task.title}</p>
                                        <p className="text-xs text-gray-600 dark:text-zinc-300">
                                            {statusLabels[task.status] || task.status}
                                        </p>
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}

                    {tasks.length > TASK_LIMIT && (
                        <button type="button" onClick={() => setShowAll((prev) => !prev)} className="w-full px-3 py-2 text-left text-sm font-medium text-gray-700 dark:text-zinc-200 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800">
                            {showAll ? 'Show less' : `View all (${tasks.length})`}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default MyTasksSidebar;