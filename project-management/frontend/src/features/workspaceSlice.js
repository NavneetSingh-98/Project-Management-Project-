import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    workspaces: [],
    currentWorkspace: null,
    loading: true,
};

// currentWorkspace and the matching workspaces[] item must both change
const onWorkspaces = (state, change) => {
    [state.currentWorkspace, ...state.workspaces].forEach((w) => {
        if (w) change(w);
    });
};

const onProjects = (state, change) => {
    onWorkspaces(state, (w) => w.projects?.forEach(change));
};

const workspaceSlice = createSlice({
    name: "workspace",
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
        },
        setWorkspaces: (state, action) => {
            state.workspaces = action.payload;
            const saved = localStorage.getItem("currentWorkspaceId");
            state.currentWorkspace = action.payload.find((w) => w.id === saved) || action.payload[0] || null;
        },
        setCurrentWorkspace: (state, action) => {
            localStorage.setItem("currentWorkspaceId", action.payload);
            state.currentWorkspace = state.workspaces.find((w) => w.id === action.payload) || null;
        },
        // payload: { workspaceId, project }
        addProject: (state, action) => {
            const { workspaceId, project } = action.payload;
            onWorkspaces(state, (w) => {
                if (w.id !== workspaceId) return;
                w.projects ||= [];
                if (!w.projects.some((p) => p.id === project.id)) w.projects.push(project);
            });
        },
        // payload: project id
        removeProject: (state, action) => {
            onWorkspaces(state, (w) => {
                w.projects = (w.projects || []).filter((p) => p.id !== action.payload);
            });
        },
        // payload: { projectId, task }
        addTask: (state, action) => {
            const { projectId, task } = action.payload;
            onProjects(state, (p) => {
                if (p.id !== projectId) return;
                p.tasks ||= [];
                if (!p.tasks.some((t) => t.id === task.id)) p.tasks.push(task);
            });
        },
        // payload: array of task ids
        removeTasks: (state, action) => {
            onProjects(state, (p) => {
                p.tasks = (p.tasks || []).filter((t) => !action.payload.includes(t.id));
            });
        },
        // payload: { id, changes }
        updateTask: (state, action) => {
            const { id, changes } = action.payload;
            onProjects(state, (p) => {
                const task = p.tasks?.find((t) => t.id === id);
                if (task) Object.assign(task, changes);
            });
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        resetWorkspace: () => ({ ...initialState, loading: false }),
    },
});

export const {
    setUser,
    setWorkspaces,
    setCurrentWorkspace,
    addProject,
    removeProject,
    addTask,
    removeTasks,
    updateTask,
    setLoading,
    resetWorkspace,
} = workspaceSlice.actions;
export default workspaceSlice.reducer;