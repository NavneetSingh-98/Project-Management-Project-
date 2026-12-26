import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { api, getToken, uploadImage } from "../api";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function TaskAttachments() {
    const [searchParams] = useSearchParams();
    const taskId = searchParams.get("taskId");
    const [files, setFiles] = useState([]);
    const [busy, setBusy] = useState(false);
    const path = `/tasks/${taskId}/attachments`;

    const loadFiles = useCallback(async () => {
        try {
            setFiles(await api(path));
        } catch (error) {
            toast.error(error.message);
        }
    }, [path]);

    useEffect(() => {
        loadFiles();
    }, [loadFiles]);

    const upload = async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > MAX_FILE_BYTES) return toast.error("File must be 5 MB or smaller");

        setBusy(true);
        try {
            await uploadImage(path, file); // your helper works for any file
            await loadFiles();
            toast.success("File uploaded");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setBusy(false);
        }
    };

    const download = async (file) => {
        try {
            const res = await fetch(`/api${path}/${file.id}`, {
                headers: { Authorization: `Bearer ${getToken()}` },
            });
            if (!res.ok) throw new Error("Download failed");
            const url = URL.createObjectURL(await res.blob());
            const link = document.createElement("a");
            link.href = url;
            link.download = file.name;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            toast.error(error.message);
        }
    };

    const remove = async (file) => {
        if (!window.confirm(`Delete ${file.name}?`)) return;
        try {
            await api(`${path}/${file.id}`, { method: "DELETE" });
            await loadFiles();
            toast.success("File deleted");
        } catch (error) {
            toast.error(error.message);
        }
    };

    return (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 text-sm text-zinc-900 dark:text-zinc-200">
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium">Attachments</h3>
                <label className="px-3 py-1 rounded bg-blue-600 text-white cursor-pointer">
                    {busy ? "Uploading..." : "Upload file"}
                    <input type="file" className="hidden" onChange={upload} disabled={busy} />
                </label>
            </div>

            {files.length === 0 && <p className="text-zinc-500">No files yet</p>}

            {files.map((file) => (
                <div key={file.id} className="flex items-center justify-between gap-3 py-1">
                    <span className="break-all">{file.name} ({Math.ceil(file.size / 1024)} KB)</span>
                    <div className="flex gap-3 shrink-0">
                        <button type="button" onClick={() => download(file)} className="text-blue-600 dark:text-blue-400">Download</button>
                        <button type="button" onClick={() => remove(file)} className="text-red-600 dark:text-red-400">Delete</button>
                    </div>
                </div>
            ))}
        </div>
    );
}