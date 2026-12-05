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

    const change = async (request, message) => {
        setBusy(true);
        try {
            dispatch(setUser(await request()));
            // member lists and task assignees show the photo too
            await dispatch(loadWorkspaces());
            toast.success(message);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setBusy(false);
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="relative w-full max-w-sm rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-200 p-6 space-y-4">
                <button type="button" className="absolute top-3 right-3" onClick={onClose}><XIcon className="size-5" /></button>
                <h2 className="text-xl font-medium">Your Profile</h2>
                <div className="flex items-center gap-3">
                    <img src={user.image || assets.profile_img_a} alt="Profile" className="size-16 rounded-full object-cover" />
                    <div className="text-sm min-w-0">
                        <p className="font-medium truncate">{user.name}</p>
                        <p className="truncate">{user.email}</p>
                    </div>
                </div>
                <label className="block text-sm">
                    Change photo (PNG, JPG, GIF or WEBP, up to 2 MB)
                    <input type="file" disabled={busy} accept="image/png,image/jpeg,image/gif,image/webp" onChange={pickFile} className="mt-2 block w-full text-sm text-zinc-500 dark:text-zinc-400 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 file:mr-3 file:px-4 file:py-2 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white file:cursor-pointer hover:file:bg-blue-700 disabled:file:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                </label>
                {user.image && (
                    <button type="button" disabled={busy} onClick={() => change(() => api("/auth/me/image", { method: "DELETE" }), "Photo removed")} className="text-sm text-red-600">
                        Remove photo
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProfileDialog;
