
import { useState, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const scrollRef = useRef(null);

    const { pathname, search } = useLocation();

    // Reset scroll position when navigating
    useEffect(() => {
        const container = scrollRef.current;

        if (container) {
            container.scrollTop = 0;
            container.scrollLeft = 0;
        }
    }, [pathname, search]);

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
                    <div
                        key={pathname}
                        className="page-transition w-full min-w-0"
                    >
                        <Outlet />
                    </div>
                </main>

            </div>
        </div>
    );
};

export default Layout;
