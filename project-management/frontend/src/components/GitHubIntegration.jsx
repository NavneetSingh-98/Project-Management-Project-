import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Eye, EyeOff, GitBranch } from "lucide-react";
import { api } from "../api";

// Set to false once the backend is ready.
const USE_SAMPLE = false;

const SAMPLE = {
    webhookUrl: "https://your-backend.onrender.com/api/github/webhook/sample-project",
    secret: "sample-secret-123",
};

const CopyRow = ({ label, value, secret = false }) => {
    const [visible, setVisible] = useState(!secret);

    return (
        <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-zinc-400">{label}</p>
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 dark:border-zinc-700">
                <code className="min-w-0 flex-1 truncate text-xs">{visible ? value : "••••••••••••••••"}</code>
                {secret && (
                    <button type="button" aria-label={visible ? "Hide secret" : "Show secret"} onClick={() => setVisible(!visible)}>
                        {visible ? <EyeOff className="size-4 text-gray-500" /> : <Eye className="size-4 text-gray-500" />}
                    </button>
                )}
                <button
                    type="button"
                    aria-label={`Copy ${label}`}
                    onClick={() =>
                        navigator.clipboard
                            .writeText(value)
                            .then(() => toast.success("Copied"))
                            .catch(() => toast.error("Could not copy"))
                    }
                >
                    <Copy className="size-4 text-gray-500" />
                </button>
            </div>
        </div>
    );
};

export default function GitHubIntegration({ projectId }) {
    const [config, setConfig] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (USE_SAMPLE) {
            setLoading(false);
            return;
        }
        api(`/projects/${projectId}/github`)
            .then((data) => setConfig(data?.secret ? data : null))
            .catch((e) => setError(e.message))
            .finally(() => setLoading(false));
    }, [projectId]);

    const connect = async () => {
        setSaving(true);
        try {
            setConfig(USE_SAMPLE ? SAMPLE : await api(`/projects/${projectId}/github`, { method: "POST" }));
            setOpen(true);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2">
                <GitBranch className="size-4" />
                <h2 className="text-sm font-semibold">GitHub Integration</h2>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
                Link commits to tasks and close tasks from your commit messages.
            </p>

            {loading ? (
                <div className="mt-4 h-9 w-full animate-pulse rounded-lg bg-gray-200 dark:bg-zinc-800" />
            ) : error ? (
                <p className="mt-4 text-xs text-gray-500 dark:text-zinc-400">{error}</p>
            ) : config && !open ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium dark:border-zinc-700"
                >
                    Show webhook settings
                </button>
            ) : config ? (
                <div className="page-enter mt-4 space-y-3">
                    <CopyRow label="Webhook URL" value={config.webhookUrl} />
                    <CopyRow label="Secret" value={config.secret} secret />
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                        In your GitHub repo open Settings, Webhooks, Add webhook. Paste both values, choose content
                        type application/json and keep "Just the push event".
                    </p>
                    <button type="button" onClick={() => setOpen(false)} className="text-xs text-blue-600">
                        Hide settings
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={connect}
                    disabled={saving}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {saving ? "Connecting..." : "Connect GitHub"}
                </button>
            )}
        </div>
    );
}