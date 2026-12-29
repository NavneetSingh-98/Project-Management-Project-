import { useSyncExternalStore } from "react";
import { useSelector } from "react-redux";

// Starred project IDs, saved in this browser for each user
const EVENT = "favorites-changed";

const read = (key) => {
    try {
        return localStorage.getItem(key) || "[]";
    } catch {
        return "[]";
    }
};

const parse = (raw) => {
    try {
        const ids = JSON.parse(raw);
        return Array.isArray(ids) ? ids.map(String) : [];
    } catch {
        return [];
    }
};

const subscribe = (callback) => {
    window.addEventListener(EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
        window.removeEventListener(EVENT, callback);
        window.removeEventListener("storage", callback);
    };
};

export const useFavorites = () => {
    const user = useSelector((state) => state.workspace.user);
    const key = `favoriteProjects_${user?.id || user?._id || "guest"}`;
    const favorites = parse(useSyncExternalStore(subscribe, () => read(key)));

    const toggleFavorite = (projectId) => {
        const target = String(projectId);
        const next = favorites.includes(target)
            ? favorites.filter((id) => id !== target)
            : [...favorites, target];
        try {
            localStorage.setItem(key, JSON.stringify(next));
        } catch (error) {
            console.error("Could not save favourites:", error);
        }
        window.dispatchEvent(new Event(EVENT));
    };

    return { favorites, toggleFavorite };
};