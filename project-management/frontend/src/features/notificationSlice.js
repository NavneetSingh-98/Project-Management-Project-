import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
// your existing API helper (it sends the login token)
import { api } from "../api";

export const fetchNotifications = createAsyncThunk("notifications/fetch", async () => {
    const data = await api("/notifications");
    return data;
});

export const markAsRead = createAsyncThunk("notifications/markAsRead", async (id) => {
    await api(`/notifications/${id}/read`, { method: "PATCH" });
    return id;
});

export const markAllAsRead = createAsyncThunk("notifications/markAllAsRead", async () => {
    await api("/notifications/read-all", { method: "PATCH" });
});

export const deleteNotification = createAsyncThunk("notifications/delete", async (id) => {
    await api(`/notifications/${id}`, { method: "DELETE" });
    return id;
});

export const deleteAllNotifications = createAsyncThunk("notifications/deleteAll", async () => {
    await api("/notifications", { method: "DELETE" });
});

const notificationSlice = createSlice({
    name: "notifications",
    initialState: { items: [] },
    reducers: {
        // for real-time updates later
        notificationReceived: (state, action) => {
            if (!state.items.some((n) => n.id === action.payload.id)) {
                state.items.unshift(action.payload);
            }
        },
        clearNotifications: (state) => {
            state.items = [];
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(deleteNotification.fulfilled, (state, action) => {
                state.items = state.items.filter((n) => n.id !== action.payload);
            })
            .addCase(deleteAllNotifications.fulfilled, (state) => {
                state.items = [];
            })
            .addCase(fetchNotifications.fulfilled, (state, action) => {
                state.items = Array.isArray(action.payload) ? action.payload : [];
            })
            .addCase(markAsRead.fulfilled, (state, action) => {
                const item = state.items.find((n) => n.id === action.payload);
                if (item) item.read = true;
            })
            .addCase(markAllAsRead.fulfilled, (state) => {
                state.items.forEach((n) => (n.read = true));
            });
    },
});

export const { notificationReceived, clearNotifications } = notificationSlice.actions;
export default notificationSlice.reducer;