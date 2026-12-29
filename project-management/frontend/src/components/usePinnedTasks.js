import { useEffect, useSyncExternalStore } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { api } from "../api";

// One shared list, so every pin button on the page stays in step
let state = { owner: null, ids: [] };
const listeners = new Set();

const setState = (next) => {
    state = next;
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

const load = async (owner) => {
    if (state.owner === owner) return;
    setState({ owner, ids: [] });
    try {
        const ids = await api("/pins");
        if (state.owner === owner) setState({ owner, ids });
    } catch (error) {
        if (state.owner === owner) state = { owner: null, ids: [] };
        toast.error(`Could not load pins: ${error.message}`);
    }
};

export const usePinnedTasks = () => {
    const user = useSelector((s) => s.workspace.user);
    const owner = user?.id || user?._id || null;
    const snapshot = useSyncExternalStore(subscribe, () => state);
    const pinned = snapshot.owner === owner ? snapshot.ids : [];

    useEffect(() => {
        if (owner) load(owner);
    }, [owner]);

    // ********** //
    const isPinned = (taskId) => pinned.includes(String(taskId));

    const togglePin = async (taskId) => {
        if (!owner) return;
        const id = String(taskId);
        const wasPinned = isPinned(id);
        const without = () => state.ids.filter((item) => item !== id);

        // Update the screen first, then save
        setState({ owner, ids: wasPinned ? without() : [...without(), id] });
        try {
            const ids = await api(`/pins/${encodeURIComponent(id)}`, { method: wasPinned ? "DELETE" : "PUT" });
            if (state.owner === owner) setState({ owner, ids });
        } catch (error) {
            if (state.owner === owner) setState({ owner, ids: wasPinned ? [...without(), id] : without() });
            toast.error(error.message);
        }
    };

    return { isPinned, togglePin };
};