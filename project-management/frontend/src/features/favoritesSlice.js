import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import {
    getFavoriteProjects,
    addFavoriteProject,
    removeFavoriteProject,
} from "../api";

export const fetchFavorites = createAsyncThunk(
    "favorites/fetch",
    () => getFavoriteProjects()
);

export const toggleFavorite = createAsyncThunk(
    "favorites/toggle",
    async (id, { getState }) => {
        const wasFavorite = getState().favorites.ids.includes(id);

        try {
            if (wasFavorite) await removeFavoriteProject(id);
            else await addFavoriteProject(id);
        } catch (error) {
            toast.error(error.message);
            throw error;
        }

        return { id, value: !wasFavorite };
    }
);

const favoritesSlice = createSlice({
    name: "favorites",
    initialState: { ids: [] },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchFavorites.fulfilled, (state, { payload }) => {
                state.ids = payload || [];
            })
            .addCase(toggleFavorite.fulfilled, (state, { payload }) => {
                state.ids = state.ids.filter((x) => x !== payload.id);
                if (payload.value) state.ids.push(payload.id);
            });
    },
});

export default favoritesSlice.reducer;