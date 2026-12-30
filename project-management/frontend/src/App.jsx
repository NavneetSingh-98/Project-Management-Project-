
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast, { Toaster } from "react-hot-toast";

import Layout from "./pages/Layout";
import AuthPage from "./pages/AuthPage";

import {
    api,
    getToken,
    setToken,
    loadWorkspaces,
} from "./api";

import {
    setUser,
    setLoading,
    setCurrentWorkspace,
} from "./features/workspaceSlice";

import { loadTheme } from "./features/themeSlice";
import useLiveUpdates from "./useLiveUpdates";

// These pages are downloaded only when first opened
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/Projects"));
const Team = lazy(() => import("./pages/Team"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails"));
const TaskDetails = lazy(() => import("./pages/TaskDetails"));
const CelebrationTest = lazy(() => import("./pages/CelebrationTest"));
const WorkloadBalancer = lazy(() => import("./components/WorkloadBalancer"));

// The sidebar and navbar stay on screen while a page loads
const page = (element) => (
    <Suspense
        fallback={
            <div
                role="status"
                aria-label="Loading"
                className="flex min-h-[70vh] w-full items-center justify-center"
            >
                <div className="size-10 animate-spin rounded-full border-4 border-blue-600/30 border-t-blue-600" />
            </div>
        }
    >
        {element}
    </Suspense>
);

// Read tokens from emailed links once, then remove them from the URL.
const params = new URLSearchParams(window.location.search);
const initialResetToken = params.get("reset");

if (params.get("invite")) {
    localStorage.setItem("inviteToken", params.get("invite"));
}

if (initialResetToken || params.get("invite")) {
    window.history.replaceState(
        null,
        "",
        window.location.pathname
    );
}

const App = () => {
    const dispatch = useDispatch();

    const { user, loading } = useSelector(
        (state) => state.workspace
    );

    const [resetToken, setResetToken] = useState(initialResetToken);

    useLiveUpdates();

    const start = useCallback(async () => {
        dispatch(setLoading(true));

        try {
            const me = await api("/auth/me");

            const invite = localStorage.getItem("inviteToken");
            let joined = null;

            if (invite) {
                try {
                    joined = (
                        await api("/invites/accept", {
                            method: "POST",
                            body: { token: invite },
                        })
                    ).id;

                    toast.success("You joined the workspace");
                } catch (error) {
                    toast.error(error.message);
                }

                localStorage.removeItem("inviteToken");
            }

            await dispatch(loadWorkspaces());

            if (joined) {
                dispatch(setCurrentWorkspace(joined));
            }

            dispatch(setUser(me));
        } catch (error) {
            toast.error(error.message);
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch]);

    // Load theme and authenticate user.
    useEffect(() => {
        dispatch(loadTheme());

        if (getToken()) {
            start();
        } else {
            dispatch(setLoading(false));
        }
    }, [dispatch, start]);

    const signedIn = ({ token }) => {
        setToken(token);
        start();
    };

    let content;

    // Loading screen
    if (loading) {
        content = (
            <div
                role="status"
                aria-label="Loading"
                className="flex min-h-screen items-center justify-center bg-white dark:bg-zinc-950"
            >
                <div className="size-12 animate-spin rounded-full border-4 border-blue-600/30 border-t-blue-600" />
            </div>
        );
    } else if (!user || resetToken) {
        content = (
            <AuthPage
                resetToken={resetToken}
                onResetDone={() => {
                    setToken(null);
                    setResetToken(null);
                }}
                onSignedIn={signedIn}
            />
        );
    } else {
        content = (
            <Routes>
                <Route path="/" element={<Layout />}>
                    <Route index element={page(<Dashboard />)} />

                    <Route path="team" element={page(<Team />)} />

                    <Route path="projects" element={page(<Projects />)} />

                    <Route
                        path="projectsDetail"
                        element={page(<ProjectDetails />)}
                    />

                    <Route
                        path="taskDetails"
                        element={page(<TaskDetails />)}
                    />

                    {/* AI Workload Balancer */}
                    <Route
                        path="workload-balancer"
                        element={page(<WorkloadBalancer />)}
                    />

                    <Route
                        path="/celebration-test"
                        element={page(<CelebrationTest />)}
                    />
                </Route>
            </Routes>
        );
    }

    return (
        <>
            {/* Global Responsive Toast Notifications */}
            <Toaster
                position="top-center"
                reverseOrder={false}
                gutter={8}
                containerStyle={{
                    top: 16,
                    left: 12,
                    right: 12,
                    zIndex: 999999,
                }}
                toastOptions={{
                    duration: 4000,
                    style: {
                        maxWidth: "100%",
                        padding: "14px 16px",
                        borderRadius: "12px",
                        fontSize: "14px",
                        fontWeight: "500",
                    },
                    success: {
                        iconTheme: {
                            primary: "#16a34a",
                            secondary: "#ffffff",
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: "#ef4444",
                            secondary: "#ffffff",
                        },
                    },
                }}
            />

            {content}
        </>
    );
};

export default App;