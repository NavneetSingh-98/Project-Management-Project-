
import { useEffect, useRef, useState } from 'react'
import WorkspaceDialog from './WorkspaceDialog'
import { NavLink } from 'react-router-dom'
import MyTasksSidebar from './MyTasksSidebar'
import ProjectSidebar from './ProjectsSidebar'
import WorkspaceDropdown from './WorkspaceDropdown'

import {
    FolderOpenIcon,
    LayoutDashboardIcon,
    SettingsIcon,
    UsersIcon,
    ScaleIcon,
    InboxIcon
} from 'lucide-react'

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }) => {

    const menuItems = [
        { name: 'Dashboard', href: '/', icon: LayoutDashboardIcon },
        { name: 'Inbox', href: '/inbox', icon: InboxIcon },
        { name: 'Projects', href: '/projects', icon: FolderOpenIcon },
        { name: 'Workload', href: '/workload-balancer', icon: UsersIcon },
        { name: 'Team', href: '/team', icon: ScaleIcon },
    ]

    const sidebarRef = useRef(null)
    const [showSettings, setShowSettings] = useState(false)

    // Close mobile sidebar when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (
                sidebarRef.current &&
                !sidebarRef.current.contains(event.target)
            ) {
                setIsSidebarOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [setIsSidebarOpen])

    return (
        <>
            {/* Mobile backdrop */}
            <div
                aria-hidden="true"
                className={`sm:hidden fixed inset-0 z-40 bg-black/60 transition-opacity duration-200 ${
                    isSidebarOpen
                        ? 'opacity-100'
                        : 'opacity-0 pointer-events-none'
                }`}
            />

            <div
                ref={sidebarRef}
                className={`z-50 bg-white dark:bg-zinc-900 min-w-68 flex flex-col h-dvh border-r border-gray-200 dark:border-zinc-800 max-sm:absolute transition-all ${
                    isSidebarOpen
                        ? 'left-0 max-sm:shadow-2xl'
                        : '-left-full'
                }`}
            >
                <WorkspaceDropdown />

                <hr className="border-gray-200 dark:border-zinc-800" />

                <div className="flex-1 overflow-y-scroll no-scrollbar flex flex-col">
                    <div>
                        <div className="p-4">

                            {menuItems.map((item) => (
                                <NavLink
                                    to={item.href}
                                    key={item.name}
                                    onClick={() => setIsSidebarOpen(false)}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 py-2 px-4 text-gray-800 dark:text-zinc-100 cursor-pointer rounded transition-all ${
                                            isActive
                                                ? 'bg-gray-100 dark:bg-zinc-900 dark:bg-gradient-to-br dark:from-zinc-800 dark:to-zinc-800/50 dark:ring-zinc-800'
                                                : 'hover:bg-gray-50 dark:hover:bg-zinc-800/60'
                                        }`
                                    }
                                >
                                    <item.icon size={16} />

                                    <p className="text-sm truncate">
                                        {item.name}
                                    </p>

                                    {item.name === 'Inbox' && (
                                        <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                                            New
                                        </span>
                                    )}
                                </NavLink>
                            ))}

                            <button
                                onClick={() => setShowSettings(true)}
                                className="flex w-full items-center gap-3 py-2 px-4 text-gray-800 dark:text-zinc-100 cursor-pointer rounded hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all"
                            >
                                <SettingsIcon size={16} />
                                <p className="text-sm truncate">Settings</p>
                            </button>
                        </div>

                        <MyTasksSidebar />
                        <ProjectSidebar />

                        {showSettings && (
                            <WorkspaceDialog
                                mode="settings"
                                onClose={() => setShowSettings(false)}
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}

export default Sidebar
