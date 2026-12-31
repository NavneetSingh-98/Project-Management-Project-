
import toast from "react-hot-toast";
import { assets } from "./assets/assets";
import { setWorkspaces } from "./features/workspaceSlice";

// ==========================================
// AUTHENTICATION HELPERS
// ==========================================

export const getToken = () => localStorage.getItem("token");

export const setToken = (token) =>
    token
        ? localStorage.setItem("token", token)
        : localStorage.removeItem("token");


// ==========================================
// COMMON API REQUEST
// ==========================================

export async function api(path, { method = "GET", body } = {}) {
    const token = getToken();
    const isForm = body instanceof FormData;

    const res = await fetch(`/api${path}`, {
        method,
        headers: {
            ...(body && !isForm && {
                "Content-Type": "application/json"
            }),
            ...(token && {
                Authorization: `Bearer ${token}`
            }),
        },
        body: isForm
            ? body
            : body
                ? JSON.stringify(body)
                : undefined,
    });

    const text = await res.text();

    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        // Response is not JSON.
    }

    if (res.status === 401 && token) {
        setToken(null);
        window.location.assign("/");
    }

    if (!res.ok) {
        throw new Error(data?.message || `Request failed (${res.status})`);
    }

    return data;
}


// ==========================================
// USER IMAGE HELPERS
// ==========================================

const withImage = (user) =>
    user && {
        ...user,
        image: user.image || assets.profile_img_a
    };


// ==========================================
// DATE HELPERS
// ==========================================

const localDate = (value) =>
    value ? `${value}T00:00:00` : null;

const endOfDay = (value) =>
    value ? `${value}T23:59:59` : null;


// ==========================================
// WORKSPACE NORMALIZATION
// ==========================================

const normalize = (workspace) => ({
    ...workspace,

    image_url:
        workspace.image_url || assets.workspace_img_default,

    owner: withImage(workspace.owner),

    members: workspace.members.map((m) => ({
        ...m,
        user: withImage(m.user)
    })),

    projects: workspace.projects.map((p) => ({
        ...p,

        start_date: localDate(p.start_date),
        end_date: localDate(p.end_date),

        members: p.members.map((m) => ({
            ...m,
            user: withImage(m.user)
        })),

        tasks: p.tasks.map((t) => ({
            ...t,
            due_date: endOfDay(t.due_date),
            assignee: withImage(t.assignee)
        })),
    })),
});


// ==========================================
// IMAGE UPLOAD
// ==========================================

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function uploadImage(path, file) {
    const body = new FormData();

    body.append("file", file);

    return api(path, {
        method: "POST",
        body
    });
}


// ==========================================
// WORKSPACE API
// ==========================================

export const loadWorkspaces = () => async (dispatch) => {
    const data = await api("/workspaces");

    dispatch(setWorkspaces(data.map(normalize)));
};


// ==========================================
// FAVORITE PROJECT API
// ==========================================

// Get favorite project IDs from MongoDB
export const getFavoriteProjects = () =>
    api("/projects/favorites");

// Save a favorite project in MongoDB
export const addFavoriteProject = (projectId) =>
    api(`/projects/${encodeURIComponent(projectId)}/favorite`, {
        method: "POST"
    });

// Remove a favorite project from MongoDB
export const removeFavoriteProject = (projectId) =>
    api(`/projects/${encodeURIComponent(projectId)}/favorite`, {
        method: "DELETE"
    });


// ==========================================
// COMMENT NORMALIZATION
// ==========================================

export const normalizeComment = (c) => ({
    ...c,
    user: withImage(c.user) || {
        name: "Former user",
        image: assets.profile_img_a
    }
});


// ==========================================
// COMMON ACTION HANDLER
// ==========================================

/**
 * Runs a change, reloads data and displays the result.
 * Returns true on success.
 */
export async function runAction(dispatch, action, message) {
    try {
        await action();

        await dispatch(loadWorkspaces());

        toast.success(message);

        return true;
    } catch (error) {
        toast.error(error.message);

        return false;
    }
}
