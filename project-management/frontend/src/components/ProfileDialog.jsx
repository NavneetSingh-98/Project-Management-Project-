import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { XIcon } from "lucide-react";
import { api, loadWorkspaces, uploadImage, MAX_IMAGE_BYTES } from "../api";
import { setUser } from "../features/workspaceSlice";
import { assets } from "../assets/assets";

const ProfileDialog = ({ onClose }) => {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.workspace.user);
    const [busy, setBusy] = useState(false);
    const [name, setName] = useState(user.name || "");
    const [saved, setSaved] = useState(false);
    const dirty = name.trim() !== (user.name || "");

    const change = async (request, message) => {
        setBusy(true);
        try {
            dispatch(setUser(await request()));
            // member lists and task assignees show the name and photo too
            await dispatch(loadWorkspaces());
            toast.success(message);
            return true;
        } catch (error) {
            toast.error(error.message);
            return false;
        } finally {
            setBusy(false);
        }
    };

    const saveName = async (e) => {
        e.preventDefault();
        if (!dirty || !name.trim()) return;
        const ok = await change(() => api("/auth/me", { method: "PUT", body: { name: name.trim() } }), "Name updated");
        if (ok) {
            setName(name.trim());
            setSaved(true);
        }
    };

    const pickFile = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > MAX_IMAGE_BYTES) return toast.error("The image must be 2 MB or smaller");
        change(() => uploadImage("/auth/me/image", file), "Profile photo updated");
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <div className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-200 p-6 space-y-4">
                <button type="button" aria-label="Close" className="absolute top-3 right-3" onClick={onClose}><XIcon className="size-5" /></button>
                <h2 className="text-xl font-medium">Account settings</h2>

                <div className="flex items-center gap-3">
                    <img src={user.image || assets.profile_img_a} alt="Profile" className="size-16 shrink-0 rounded-full object-cover" />
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <label className="cursor-pointer">
                            <input type="file" disabled={busy} accept="image/png,image/jpeg,image/gif,image/webp" onChange={pickFile} className="sr-only peer" />
                            <span className="inline-block px-4 py-2 rounded font-medium bg-blue-600 text-white hover:bg-blue-700 peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                                Change photo
                            </span>
                        </label>
                        {user.image && (
                            <button type="button" disabled={busy} onClick={() => change(() => api("/auth/me/image", { method: "DELETE" }), "Photo removed")} className="text-red-600">
                                Remove photo
                            </button>
                        )}
                    </div>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">PNG, JPG, GIF or WEBP, up to 2 MB</p>

                <form onSubmit={saveName} className="space-y-3">
                    <label className="block text-sm font-medium">
                        Name
                        <input value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} maxLength={80} required className="mt-1 w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 font-normal" />
                    </label>
                    <div className="text-sm">
                        <p className="font-medium">Email</p>
                        <p className="break-all text-zinc-700 dark:text-zinc-300">{user.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button disabled={busy || !dirty || !name.trim()} className="px-4 py-2 rounded text-sm bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed">
                            Save
                        </button>
                        <span role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{saved && !dirty ? "Saved" : ""}</span>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProfileDialog;