import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { api } from "../api";

// Warns about similar tasks while you type a title
export default function SimilarTasks({ projectId, title = "" }) {
    const [matches, setMatches] = useState([]);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const text = title.trim();
        setMatches([]);
        setError("");
        setChecking(false);
        if (!projectId || text.length < 8) return;

        let cancelled = false;
        // wait until typing stops, to avoid calling AI on every letter
        const timer = setTimeout(async () => {
            setChecking(true);
            try {
                const data = await api("/ai/duplicates", { method: "POST", body: { projectId, title: text } });
                if (!cancelled) setMatches(data);
            } catch (e) {
                if (!cancelled) setError(e.message);
            } finally {
                if (!cancelled) setChecking(false);
            }
        }, 1500);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [projectId, title]);

    if (checking) {
        return (
            <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                <Loader2 className="size-3 animate-spin" /> Checking for similar tasks...
            </p>
        );
    }

    if (error) return <p className="mt-2 text-xs text-gray-500">{error}</p>;
    if (matches.length === 0) return null;

    return (
        <div className="page-enter mt-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4" /> A similar task may already exist
            </p>
            <ul className="mt-2 space-y-1">
                {matches.map((m) => (
                    <li key={m.id}>
                        <span className="font-medium">{m.title}</span> ({m.status.replaceAll("_", " ")}): {m.reason}
                    </li>
                ))}
            </ul>
        </div>
    );
}