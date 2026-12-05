import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    workspaces: [],
    currentWorkspace: null,
    loading: true,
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
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        resetWorkspace: () => ({ ...initialState, loading: false }),
    },
});

export const { setUser, setWorkspaces, setCurrentWorkspace, setLoading, resetWorkspace } = workspaceSlice.actions;
export default workspaceSlice.reducer;
