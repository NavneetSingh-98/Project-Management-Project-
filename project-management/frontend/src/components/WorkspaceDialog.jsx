import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { api, runAction, uploadImage, MAX_IMAGE_BYTES } from "../api";
import { setCurrentWorkspace } from "../features/workspaceSlice";

const input = "w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 text-sm";

/** mode "create" makes a new workspace, mode "settings" edits the current one. */
const WorkspaceDialog = ({ mode, onClose }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    //New 
    const { currentWorkspace, user } = useSelector((state) => state.workspace);
    const editing = mode === "settings" && currentWorkspace;
    const [name, setName] = useState(editing ? currentWorkspace.name : "");
    const [description, setDescription] = useState((editing && currentWorkspace.description) || "");

    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [busy, setBusy] = useState(false);


    // For URL 
    useEffect(() => {
        if (!file) return setPreview("");
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    //for pick file from file manager 
    const pickFile = (e) => {
        const chosen = e.target.files?.[0] || null;
        if (chosen && chosen.size > MAX_IMAGE_BYTES) {
            toast.error("The image must be 2 MB or smaller");
            e.target.value = "";
            return setFile(null);
        }
        setFile(chosen);
    };

    const removeImage = async () => {
        if (await runAction(dispatch, () => api(`/workspaces/${currentWorkspace.id}/image`, { method: "DELETE" }), "Image removed")) setFile(null);
    };

    const isAdmin = editing && currentWorkspace.members.some((m) => m.userId === user.id && m.role === "ADMIN");

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        let workspaceId = editing ? currentWorkspace.id : null;
        const ok = await runAction(dispatch, async () => {
            const body = { name, description };
            if (editing) await api(`/workspaces/${workspaceId}`, { method: "PUT", body });
            else workspaceId = (await api("/workspaces", { method: "POST", body })).id;
            if (file) {
                try {
                    await uploadImage(`/workspaces/${workspaceId}/image`, file);
                } catch (error) {
                    // the workspace is already saved, so do not let a retry create it twice
                    toast.error(`Image not uploaded: ${error.message}`);
                }
            }
        }, editing ? "Workspace saved" : "Workspace created");
        setBusy(false);
        if (!ok) return;
        if (!editing) dispatch(setCurrentWorkspace(workspaceId));
        onClose();
    };

    const member = (userId, method, body, message) => runAction(dispatch,
        () => api(`/workspaces/${currentWorkspace.id}/members/${userId}`, { method, body }), message);

    const remove = async () => {
        if (!window.confirm(`Delete "${currentWorkspace.name}" with all its projects and tasks? This cannot be undone.`)) return;
        if (await runAction(dispatch, () => api(`/workspaces/${currentWorkspace.id}`, { method: "DELETE" }), "Workspace deleted")) {
            onClose();
            navigate("/");
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left">
            <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-200 p-6">
                <button type="button" className="absolute top-3 right-3" onClick={onClose}><XIcon className="size-5" /></button>
                <h2 className="text-xl font-medium mb-4">{editing ? "Workspace Settings" : "Create Workspace"}</h2>
                <form onSubmit={submit} className="space-y-3">
                    <input className={input} placeholder="Workspace name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
                    {(!editing || isAdmin) && (
                        <div className="flex items-center gap-3">
                            {(preview || editing) && <img src={preview || currentWorkspace.image_url} alt="Workspace" className="size-14 rounded object-cover" />}
                            <label className="text-sm">
                                Workspace image (PNG, JPG, GIF or WEBP, up to 2 MB)
                                <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={pickFile} className="mt-2 block w-full text-sm text-zinc-500 dark:text-zinc-400 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 file:mr-3 file:px-4 file:py-2 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white file:cursor-pointer hover:file:bg-blue-700 disabled:file:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                            </label>
                        </div>
                    )}
                    {editing && isAdmin && currentWorkspace.image_url.startsWith("/api/") && <button type="button" onClick={removeImage} className="text-sm text-red-600">Remove image</button>}
                    <textarea className={input} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
                    {(!editing || isAdmin) && <button disabled={busy} className="px-4 py-2 rounded text-sm bg-blue-600 text-white disabled:opacity-50">{editing ? "Save" : "Create"}</button>}
                </form>

                {isAdmin && (
                    <div className="mt-6 space-y-2">
                        <h3 className="font-medium">Members</h3>
                        {currentWorkspace.members.map((m) => (
                            <div key={m.userId} className="flex items-center justify-between gap-2 text-sm">
                                <span className="truncate">{m.user?.email}</span>
                                {m.userId === currentWorkspace.ownerId ? <span>Owner</span> : (
                                    <span className="flex gap-2">
                                        <select className="rounded border dark:bg-zinc-900" value={m.role} onChange={(e) => member(m.userId, "PUT", { role: e.target.value }, "Role updated")}>
                                            <option value="MEMBER">Member</option>
                                            <option value="ADMIN">Admin</option>
                                        </select>
                                        <button type="button" className="text-red-600" onClick={() => window.confirm("Remove this member?") && member(m.userId, "DELETE", undefined, "Member removed")}>Remove</button>
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
                {isAdmin && <button type="button" onClick={remove} className="mt-6 w-full px-4 py-2 rounded text-sm border border-red-600 text-red-600">Delete workspace</button>}
            </div>
        </div>
    );
};

export default WorkspaceDialog;
