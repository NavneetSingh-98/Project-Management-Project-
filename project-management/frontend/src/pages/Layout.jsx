
import { useState, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const scrollRef = useRef(null);

    const { pathname, search } = useLocation();

    // Reset page scroll when navigating.
    useEffect(() => {
        scrollRef.current?.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });
    }, [pathname, search]);

    return (
        <div className="flex w-full max-w-full overflow-x-hidden bg-white dark:bg-zinc-950 text-gray-900 dark:text-slate-100">

            {/* Sidebar stays stationary */}
            <Sidebar
                isSidebarOpen={isSidebarOpen}
                setIsSidebarOpen={setIsSidebarOpen}
            />

            <div className="flex-1 min-w-0 flex flex-col h-dvh">

                {/* Navbar stays stationary */}
                <Navbar
                    isSidebarOpen={isSidebarOpen}
                    setIsSidebarOpen={setIsSidebarOpen}
                />

                {/* Scrollable page content */}
                <div
                    ref={scrollRef}
                    className="flex-1 h-full min-w-0 p-4 sm:p-6 xl:p-10 xl:px-16 overflow-y-auto overflow-x-hidden"
                >
                    {/* Only page content animates */}
                    <div
                        key={pathname}
                        className="page-transition w-full min-w-0"
                    >
                        <Outlet />
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Layout;
