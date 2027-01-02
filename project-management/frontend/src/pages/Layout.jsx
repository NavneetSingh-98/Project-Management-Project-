import { Suspense, useState, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import "./page-fade.css";
import TaskCelebration from "../components/TaskCelebration";

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const scrollRef = useRef(null);

    const { pathname, search } = useLocation();

    // A new page, project or task starts at the top. Changing tabs does not.
    const params = new URLSearchParams(search);
    const pageKey = `${pathname}|${params.get("id")}|${params.get("taskId")}`;

    // Runs before the screen is painted, so there is no visible jump
    useLayoutEffect(() => {
        const container = scrollRef.current;

        if (container) {
            container.scrollTop = 0;
            container.scrollLeft = 0;
        }
    }, [pageKey]);

    return (
        <div className="flex w-full max-w-full overflow-x-hidden bg-white dark:bg-zinc-950 text-gray-900 dark:text-slate-100">

            {/* Sidebar */}
            <Sidebar
                isSidebarOpen={isSidebarOpen}
                setIsSidebarOpen={setIsSidebarOpen}
            />

            <div className="flex-1 min-w-0 flex flex-col h-dvh">

                {/* Navbar */}
                <Navbar
                    isSidebarOpen={isSidebarOpen}
                    setIsSidebarOpen={setIsSidebarOpen}
                />

                {/* Scrollable page content */}
                <main
                    ref={scrollRef}
                    className="flex-1 min-h-0 min-w-0 p-4 sm:p-6 xl:p-10 xl:px-16 overflow-y-auto overflow-x-hidden overscroll-contain"
                >
                    {/* The animated div appears only after the page has loaded */}
                    <Suspense fallback={null}>
                        <div
                            key={pathname}
                            className="page-fade w-full min-w-0"
                        >
                            <Outlet />
                        </div>
                    </Suspense>
                </main>

            </div>
            <TaskCelebration />
        </div>
    );
};

export default Layout;