import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { fetchFavorites } from '../features/favoritesSlice'


const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const scrollRef = useRef(null)
    const { pathname, search } = useLocation()
    const dispatch = useDispatch()

    // Load favorite projects from MongoDB
    useEffect(() => {
        dispatch(fetchFavorites())
    }, [dispatch])

    // Every time you open a new page, start from the top
    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0, left: 0 })
    }, [pathname, search])

    return (
        <div className="flex w-full max-w-full overflow-x-hidden bg-white dark:bg-zinc-950 text-gray-900 dark:text-slate-100">
            <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
            <div className="flex-1 min-w-0 flex flex-col h-dvh">
                <Navbar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <div ref={scrollRef} className="flex-1 h-full min-w-0 p-4 sm:p-6 xl:p-10 xl:px-16 overflow-y-auto overflow-x-hidden">
                    <div key={pathname} className="page-transition">
                        <Outlet />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Layout