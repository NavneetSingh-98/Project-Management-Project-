import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, GitCommitHorizontal } from "lucide-react";
import { api } from "../api";


const USE_SAMPLE = false;

const SAMPLE = [
    { sha: "9f3c2a1b7d", message: "fixes login validation", author: "Navneet", url: "https://github.com" },
];

export default function TaskCommits({ taskId }) {
    const [commits, setCommits] = useState([]);
    const [loading, setLoading] = useState(true);
    const code = `TASK-${taskId.slice(-6).toUpperCase()}`;

    const load = useCallback(async () => {
        try {
            setCommits(USE_SAMPLE ? SAMPLE : await api(`/tasks/${taskId}/commits`));
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [taskId]);

    useEffect(() => {
        load();
        window.addEventListener("data-changed", load);
        return () => window.removeEventListener("data-changed", load);
    }, [load]);

    const copy = () =>
        navigator.clipboard
            .writeText(`fixes ${code}`)
            .then(() => toast.success("Copied"))
            .catch(() => toast.error("Could not copy"));

    return (
        <div className="w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">GitHub Commits</h2>
                <button
                    type="button"
                    onClick={copy}
                    className="flex items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-1 text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                    fixes {code} <Copy className="size-3" />
                </button>
            </div>

            {loading ? (
                <div className="mt-3 h-10 animate-pulse rounded-lg bg-gray-200 dark:bg-zinc-800" />
            ) : commits.length === 0 ? (
                <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">
                    No commits yet. Add {code} to a commit message.
                </p>
            ) : (
                <ul className="mt-3 space-y-2">
                    {commits.map((c) => (
                        <li key={c.sha}>
                            <a href={c.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-start gap-2">
                                <GitCommitHorizontal className="mt-0.5 size-4 shrink-0 text-gray-500" />
                                <span className="min-w-0">
                                    <span className="block truncate text-xs font-medium text-gray-800 dark:text-zinc-200">
                                        {c.message}
                                    </span>
                                    <span className="text-[11px] text-gray-500">
                                        {c.sha.slice(0, 7)} · {c.author}
                                    </span>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}