import { useCallback, useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast, { Toaster } from "react-hot-toast";
import Layout from "./pages/Layout";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Team from "./pages/Team";
import ProjectDetails from "./pages/ProjectDetails";
import TaskDetails from "./pages/TaskDetails";
import AuthPage from "./pages/AuthPage";
import { api, getToken, setToken, loadWorkspaces } from "./api";
import { setUser, setLoading, setCurrentWorkspace } from "./features/workspaceSlice";
import { loadTheme } from "./features/themeSlice";

// Read the tokens from emailed links once, then remove them from the address bar.
const params = new URLSearchParams(window.location.search);
const initialResetToken = params.get("reset");
if (params.get("invite")) localStorage.setItem("inviteToken", params.get("invite"));
if (initialResetToken || params.get("invite")) window.history.replaceState(null, "", window.location.pathname);

const App = () => {
    const dispatch = useDispatch();
    const { user, loading } = useSelector((state) => state.workspace);
    const [resetToken, setResetToken] = useState(initialResetToken);

    const start = useCallback(async () => {
        dispatch(setLoading(true));
        try {
            const me = await api("/auth/me");
            const invite = localStorage.getItem("inviteToken");
            let joined = null;
            if (invite) {
                try {
                    joined = (await api("/invites/accept", { method: "POST", body: { token: invite } })).id;
                    toast.success("You joined the workspace");
                } catch (error) {
                    toast.error(error.message);
                }
                localStorage.removeItem("inviteToken");
            }
            await dispatch(loadWorkspaces());
            if (joined) dispatch(setCurrentWorkspace(joined));
            dispatch(setUser(me));
        } catch (error) {
            toast.error(error.message);
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch]);

    useEffect(() => {
        dispatch(loadTheme());
        if (getToken()) start();
        else dispatch(setLoading(false));
    }, [dispatch, start]);

    const signedIn = ({ token }) => {
        setToken(token);
        start();
    };

    let content;
    if(loading){
    <div className="flex items-center justify-center gap-3">
    <div className="size-8 rounded-full border-4 border-gray-200 dark:border-zinc-700 border-t-blue-500 animate-spin"></div>
    <span className="text-sm text-gray-600 dark:text-zinc-300">Loading...</span>
</div>
    } else if (!user || resetToken) {
        content = <AuthPage resetToken={resetToken} onResetDone={() => { setToken(null); setResetToken(null); }} onSignedIn={signedIn} />;
    } else {
        content = (
            <Routes>
                <Route path="/" element={<Layout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="team" element={<Team />} />
                    <Route path="projects" element={<Projects />} />
                    <Route path="projectsDetail" element={<ProjectDetails />} />
                    <Route path="taskDetails" element={<TaskDetails />} />
                </Route>
            </Routes>
        );
    }
    

    return (
        <>
            <Toaster />
            {content}
        </>
    );
};

export default App;
