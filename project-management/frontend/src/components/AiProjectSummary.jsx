import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "../api";

export default function AiProjectSummary({ project, tasks }) {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);

 const generate = async () => {
    setLoading(true);
    try {
        const data = await api("/ai/summary", {
            method: "POST",
            body: {
                projectName: project.name,
                tasks: tasks.map((t) => ({
                    title: t.title,
                    status: t.status,
                    priority: t.priority,
                    dueDate: t.due_date?.slice(0, 10),
                })),
            },
        });
        setResult(data);
    } catch (error) {
        toast.error(error.message || "Summary failed");
    } finally {
        setLoading(false);
    }
};

    return (
        <div className="mb-6 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
            <div className="flex items-center justify-between gap-3">
                <h3 className="font-medium">AI Project Summary</h3>
                <button type="button" onClick={generate} disabled={loading || tasks.length === 0} className="px-4 py-2 text-sm rounded bg-purple-600 text-white disabled:opacity-50">
                    {loading ? "Analyzing..." : "Generate Summary"}
                </button>
            </div>

            {result && (
                <div className="mt-4 space-y-3 text-sm">
                    <p>{result.summary}</p>
                    {[["Risks", result.risks], ["Next steps", result.nextSteps]].map(([title, items]) => (
                        <div key={title}>
                            <p className="font-medium">{title}</p>
                            <ul className="list-disc pl-5 text-zinc-600 dark:text-zinc-400">
                                {items?.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}