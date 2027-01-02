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

    // Last saved values, used to tell whether anything has changed
    const [savedValues, setSavedValues] = useState({ name, description });
    const [justSaved, setJustSaved] = useState(false);
    const dirty = Boolean(file) || name !== savedValues.name || description !== savedValues.description;

    // What is waiting for confirmation: { type: "member", userId, email } or { type: "workspace" }
    const [confirming, setConfirming] = useState(null);
    const [tab, setTab] = useState("general");
    const [typedName, setTypedName] = useState("");
    const nameMatches = typedName.trim() === currentWorkspace?.name?.trim();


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
        setJustSaved(false);
        e.target.value = ""; // lets the same file be picked again
    };

    const removeImage = async () => {
        if (await runAction(dispatch, () => api(`/workspaces/${currentWorkspace.id}/image`, { method: "DELETE" }), "Image removed")) setFile(null);
    };

    const isAdmin = editing && currentWorkspace.members.some((m) => m.userId === user.id && m.role === "ADMIN");

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setJustSaved(false);
        let imageFailed = false;
        let workspaceId = editing ? currentWorkspace.id : null;
        const ok = await runAction(dispatch, async () => {
            const body = { name, description };
            if (editing) await api(`/workspaces/${workspaceId}`, { method: "PUT", body });
            else workspaceId = (await api("/workspaces", { method: "POST", body })).id;
            if (file) {
                try {
                    await uploadImage(`/workspaces/${workspaceId}/image`, file);
                } catch (error) {
                    imageFailed = true;
                    // the workspace is already saved, so do not let a retry create it twice
                    toast.error(`Image not uploaded: ${error.message}`);
                }
            }
        }, editing ? "Workspace saved" : "Workspace created");
        setBusy(false);
        if (!ok) return;
        if (!editing) {
            dispatch(setCurrentWorkspace(workspaceId));
            onClose();
            return;
        }
        // Settings stay open so the "Saved" message can be seen
        setSavedValues({ name, description });
        if (!imageFailed) {
            setFile(null);
            setJustSaved(true);
        }
    };

    const member = (userId, method, body, message) => runAction(dispatch,
        () => api(`/workspaces/${currentWorkspace.id}/members/${userId}`, { method, body }), message);

    const askToConfirm = (target) => {
        setTypedName("");
        setConfirming(target);
    };

    const confirmAction = async (e) => {
        e.preventDefault();
        if (!nameMatches || busy) return;
        setBusy(true);
        if (confirming.type === "member") {
            if (await member(confirming.userId, "DELETE", undefined, "Member removed")) setConfirming(null);
        } else if (await runAction(dispatch, () => api(`/workspaces/${currentWorkspace.id}`, { method: "DELETE" }), "Workspace deleted")) {
            onClose();
            navigate("/");
        }
        setBusy(false);
    };

    // A plain function, not a component, so the text box keeps focus while typing
    const confirmBox = () => (
        <form onSubmit={confirmAction} className="mt-2 space-y-2 rounded border border-red-600 p-3 text-sm">
            <p>
                {confirming.type === "member"
                    ? <>Remove <span className="break-all font-medium">{confirming.email}</span> from this workspace?</>
                    : "Delete this workspace with all its projects and tasks? This cannot be undone."}
            </p>
            <label className="block">
                Type <span className="font-semibold break-all">{currentWorkspace.name}</span> to confirm
                <input className={`${input} mt-1`} value={typedName} onChange={(e) => setTypedName(e.target.value)} autoFocus autoComplete="off" />
            </label>
            <div className="flex gap-2">
                <button disabled={!nameMatches || busy} className="px-3 py-1.5 rounded bg-red-600 text-white disabled:opacity-50">
                    {confirming.type === "member" ? "Remove member" : "Delete workspace"}
                </button>
                <button type="button" onClick={() => setConfirming(null)} className="px-3 py-1.5 rounded border border-zinc-300 dark:border-zinc-700">Cancel</button>
            </div>
        </form>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left animate-overlay-in">
            <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-200 p-6 animate-dialog-in">
                <button type="button" className="absolute top-3 right-3" onClick={onClose}><XIcon className="size-5" /></button>
                <h2 className="text-xl font-medium mb-4">{editing ? "Workspace Settings" : "Create Workspace"}</h2>
                {isAdmin && (
                    <div className="flex mb-4 border-b border-zinc-200 dark:border-zinc-800">
                        {[["general", "General"], ["members", `Members (${currentWorkspace.members.length})`]].map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={tab === id}
                                onClick={() => { setTab(id); setConfirming(null); }}
                                className={`flex-1 py-2 text-sm font-medium border-b-2 ${tab === id
                                    ? "border-blue-600 text-blue-700 dark:text-blue-400"
                                    : "border-transparent text-zinc-700 dark:text-zinc-300"}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
                <form onSubmit={submit} className={`space-y-3 ${tab === "general" ? "" : "hidden"}`}>
                    <label className="block text-sm font-medium">
                        Workspace name
                        <input className={`${input} mt-1 font-normal`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
                    </label>
                    {(!editing || isAdmin) && (
                        <div className="flex items-start gap-3">
                            {(preview || editing) && <img src={preview || currentWorkspace.image_url} alt="Workspace" className="size-14 shrink-0 rounded object-cover" />}
                            <div className="min-w-0 text-sm">
                                <p className="mb-2">Workspace image (PNG, JPG, GIF or WEBP, up to 2 MB)</p>
                                <label className="inline-block cursor-pointer">
                                    <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={pickFile} className="sr-only peer" />
                                    <span className="inline-block px-4 py-2 rounded font-medium bg-blue-600 text-white hover:bg-blue-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                                        Choose image
                                    </span>
                                </label>
                                {file && <p className="mt-1 break-all text-zinc-700 dark:text-zinc-300">{file.name}</p>}
                            </div>
                        </div>
                    )}
                    {editing && isAdmin && currentWorkspace.image_url.startsWith("/api/") && <button type="button" onClick={removeImage} className="text-sm text-red-600">Remove image</button>}
                    <label className="block text-sm font-medium">
                        Description
                        <textarea className={`${input} mt-1 font-normal`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
                    </label>
                    {(!editing || isAdmin) && (
                        <div className="flex items-center gap-3">
                            <button disabled={busy || (editing && !dirty)} className="px-4 py-2 rounded text-sm bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed">
                                {busy && !confirming ? "Saving..." : editing ? "Save" : "Create"}
                            </button>
                            <span role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{justSaved && !dirty ? "Saved" : ""}</span>
                        </div>
                    )}
                </form>

                {isAdmin && tab === "members" && (
                    <div>
                        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {currentWorkspace.members.map((m) => (
                                <li key={m.userId} className="py-3 text-sm">
                                    <p className="break-all">{m.user?.email}</p>
                                    {m.userId === currentWorkspace.ownerId ? (
                                        <p className="mt-1 text-zinc-700 dark:text-zinc-300">Owner</p>
                                    ) : (
                                        <div className="mt-2 flex flex-col items-start gap-2">
                                            <select aria-label={`Role for ${m.user?.email}`} className="rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 px-2 py-1" value={m.role} onChange={(e) => member(m.userId, "PUT", { role: e.target.value }, "Role updated")}>
                                                <option value="MEMBER">Member</option>
                                                <option value="ADMIN">Admin</option>
                                            </select>
                                            <button type="button" className="text-red-600" onClick={() => askToConfirm({ type: "member", userId: m.userId, email: m.user?.email })}>Remove</button>
                                        </div>
                                    )}
                                    {confirming?.type === "member" && confirming.userId === m.userId && confirmBox()}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                {isAdmin && tab === "general" && (confirming?.type === "workspace"
                    ? <div className="mt-4">{confirmBox()}</div>
                    : <button type="button" onClick={() => askToConfirm({ type: "workspace" })} className="mt-6 w-full px-4 py-2 rounded text-sm border border-red-600 text-red-600">Delete workspace</button>)}
            </div>
        </div>
    );
};

export default WorkspaceDialog;