import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Bell, Trash2 } from "lucide-react";
import { fetchNotifications, markAsRead, markAllAsRead, deleteNotification, deleteAllNotifications } from "../features/notificationSlice";

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [deletingIds, setDeletingIds] = useState([]);
    const [clearing, setClearing] = useState(false);
    const [toast, setToast] = useState(null); // { text, error }
    const boxRef = useRef(null);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const items = useSelector((state) => state.notifications.items);
    const unread = items.filter((n) => !n.read).length;

    // load now, then refresh every 30 seconds
    useEffect(() => {
        dispatch(fetchNotifications());
        const timer = setInterval(() => dispatch(fetchNotifications()), 30000);
        return () => clearInterval(timer);
    }, [dispatch]);

    // close when clicking outside
    useEffect(() => {
        const close = (e) => {
            if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, []);

    // hide the message after 2 seconds
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 2000);
        return () => clearTimeout(timer);
    }, [toast]);

    const handleDelete = async (id) => {
        setDeletingIds((ids) => [...ids, id]);
        try {
            await dispatch(deleteNotification(id)).unwrap();
            setToast({ text: "Notification deleted" });
        } catch {
            setToast({ text: "Could not delete notification", error: true });
        } finally {
            setDeletingIds((ids) => ids.filter((x) => x !== id));
        }
    };

    const handleClearAll = async () => {
        setClearing(true);
        try {
            await dispatch(deleteAllNotifications()).unwrap();
            setToast({ text: "All notifications cleared" });
        } catch {
            setToast({ text: "Could not clear notifications", error: true });
        } finally {
            setClearing(false);
        }
    };

    const handleClick = (n) => {
        if (!n.read) dispatch(markAsRead(n.id));
        setOpen(false);
        if (n.link) navigate(n.link);
    };

    return (
        <div className="relative" ref={boxRef}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800"
            >
                <Bell className="size-5 text-gray-700 dark:text-zinc-200" />
                {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-lg z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-zinc-800">
                        <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Notifications</h3>
                        {unread > 0 && (
                            <button type="button" onClick={() => dispatch(markAllAsRead())} className="text-xs text-blue-600 hover:underline">
                                Mark all as read
                            </button>
                        )}
                    </div>

                    {toast && (
                        <p
                            role="status"
                            className={`px-4 py-2 text-xs font-medium ${
                                toast.error
                                    ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                                    : "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"
                            }`}
                        >
                            {toast.text}
                        </p>
                    )}

                    <div className="max-h-96 overflow-y-auto">
                        {items.length > 0 && (
                            <button type="button" onClick={handleClearAll} disabled={clearing} className="block ml-auto px-4 py-2 text-xs text-red-500 hover:underline disabled:opacity-50">
                                {clearing ? "Clearing..." : "Clear all"}
                            </button>
                        )}
                        {items.length === 0 ? (
                            <p className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</p>
                        ) : (
                            items.map((n) => {
                                const deleting = clearing || deletingIds.includes(n.id);

                                return (
                                <div
                                    key={n.id}
                                    className={`flex items-start border-b border-gray-100 dark:border-zinc-800 transition-all duration-300 ${
                                        deleting
                                            ? "opacity-50 bg-red-50 dark:bg-red-950/30"
                                            : `hover:bg-gray-50 dark:hover:bg-zinc-800 ${n.read ? "" : "bg-blue-50 dark:bg-blue-950/30"}`
                                    }`}
                                >
                                    <button type="button" onClick={() => handleClick(n)} className="flex-1 min-w-0 text-left px-4 py-3">
                                        <p className="text-sm font-medium text-gray-900 dark:text-white">{n.title}</p>
                                        <p className="text-xs text-gray-600 dark:text-zinc-400">{n.message}</p>
                                        <p className="text-[11px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(n.id)}
                                        disabled={deleting}
                                        aria-label="Delete notification"
                                        title="Delete"
                                        className="p-3 text-gray-400 hover:text-red-500"
                                    >
                                        {deleting ? (
                                            <span className="text-xs text-red-500">Deleting...</span>
                                        ) : (
                                            <Trash2 className="size-4" />
                                        )}
                                    </button>
                                </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}