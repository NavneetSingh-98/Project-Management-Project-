import { configureStore } from "@reduxjs/toolkit";
import workspaceReducer from "../features/workspaceSlice";
import themeReducer from "../features/themeSlice";
import notificationReducer from "../features/notificationSlice";
import favoritesReducer from "../features/favoritesSlice";

export const store = configureStore({
    reducer: {
        workspace: workspaceReducer,
        theme: themeReducer,
        notifications: notificationReducer,
        favorites: favoritesReducer,
    },
});