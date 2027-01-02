
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";

import WorkspaceDialog from "./WorkspaceDialog";
import MyTasksSidebar from "./MyTasksSidebar";
import ProjectSidebar from "./ProjectsSidebar";
import WorkspaceDropdown from "./WorkspaceDropdown";


import {
    FolderOpenIcon,
    LayoutDashboardIcon,
    SettingsIcon,
    UsersIcon,
    ScaleIcon,
    HeartHandshakeIcon,
} from "lucide-react";

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }) => {
    const menuItems = [
        { name: "Dashboard", href: "/", icon: LayoutDashboardIcon },
        { name: "Projects", href: "/projects", icon: FolderOpenIcon },
        { name: "Workload", href: "/workload-balancer", icon: ScaleIcon },
        { name: "Team", href: "/team", icon: UsersIcon },
        { name: "Appreciation", href: "/appreciation", icon: HeartHandshakeIcon },
    ];

    const sidebarRef = useRef(null);
    const [showSettings, setShowSettings] = useState(false);

    useEffect(() => {
        function handleClickOutside(event) {
            if (
                sidebarRef.current &&
                !sidebarRef.current.contains(event.target)
            ) {
                setIsSidebarOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [setIsSidebarOpen]);

    return (
        <>
            {/* Mobile Sidebar Overlay */}
            <div
                aria-hidden="true"
                className={`sm:hidden fixed inset-0 z-40 bg-black/60 transition-opacity duration-200 ${
                    isSidebarOpen
                        ? "opacity-100"
                        : "opacity-0 pointer-events-none"
                }`}
            />

            {/* Sidebar */}
            <div
                ref={sidebarRef}
                className={`z-50 bg-white dark:bg-zinc-900 w-68 min-w-68 max-w-68 shrink-0 flex flex-col h-dvh border-r border-gray-200 dark:border-zinc-800 max-sm:absolute transition-[left] ${
                    isSidebarOpen
                        ? "left-0 max-sm:shadow-2xl"
                        : "-left-full"
                }`}
            >
                <WorkspaceDropdown />

                <hr className="border-gray-200 dark:border-zinc-800" />

                <div className="flex-1 min-w-0 overflow-y-scroll overflow-x-hidden no-scrollbar flex flex-col">
                    <div className="min-w-0">

                        {/* Navigation Menu */}
                        <div className="p-4">
                            {menuItems.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        to={item.href}
                                        key={item.name}
                                        end={item.href === "/"}
                                        onClick={() => setIsSidebarOpen(false)}
                                        className={({ isActive }) =>
                                            `flex items-center gap-3 py-2 px-4 text-gray-800 dark:text-zinc-100 cursor-pointer rounded transition-colors ${
                                                isActive
                                                    ? "bg-gray-100 dark:bg-zinc-900 dark:bg-gradient-to-br dark:from-zinc-800 dark:to-zinc-800/50 dark:ring-zinc-800"
                                                    : "hover:bg-gray-50 dark:hover:bg-zinc-800/60"
                                            }`
                                        }
                                    >
                                        <Icon size={16} />

                                        <p className="text-sm truncate">
                                            {item.name}
                                        </p>
                                    </NavLink>
                                );
                            })}

                            {/* Settings */}
                            <button
                                onClick={() => setShowSettings(true)}
                                className="flex w-full items-center gap-3 py-2 px-4 text-gray-800 dark:text-zinc-100 cursor-pointer rounded hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all"
                            >
                                <SettingsIcon size={16} />
                                <p className="text-sm truncate">Settings</p>
                            </button>
                        </div>

                        {/* My Tasks */}
                        <MyTasksSidebar />

                        {/* Projects */}
                        <ProjectSidebar />

                        {/* Workspace Settings Dialog */}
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
    );
};

export default Sidebar;
