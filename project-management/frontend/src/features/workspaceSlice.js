import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    workspaces: [],
    currentWorkspace: null,
    loading: true,
};

// currentWorkspace and the matching workspaces[] item must both change
const onProjects = (state, change) => {
    [state.currentWorkspace, ...state.workspaces].forEach((w) =>
        w?.projects?.forEach(change)
    );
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
    removeTasks,
    updateTask,
    setLoading,
    resetWorkspace,
} = workspaceSlice.actions;
export default workspaceSlice.reducer;