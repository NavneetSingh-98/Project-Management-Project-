
import { useState } from "react";
import { Sparkles, AlertTriangle, ListChecks, FileText } from "lucide-react";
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
        <div className="w-full min-w-0 mb-6 space-y-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 sm:p-5">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-500/10">
                        <FileText
                            size={20}
                            className="text-purple-600 dark:text-purple-400"
                        />
                    </div>

                    <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                            AI Project Summary
                        </h3>

                        <p className="text-xs text-zinc-500 mt-0.5">
                            Get AI-powered project insights
                        </p>
                    </div>
                </div>

                {/* Generate Button */}
                <button
                    type="button"
                    onClick={generate}
                    disabled={loading || tasks.length === 0}
                    className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 px-5 py-3 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Sparkles size={16} />

                    {loading ? "Analyzing..." : "Generate Summary"}
                </button>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 text-center">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />

                    <p className="text-sm text-zinc-500">
                        AI is analyzing your project...
                    </p>
                </div>
            )}

            {/* Summary Result */}
            {result && !loading && (
                <div className="space-y-4">

                    {/* Main Summary */}
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Sparkles
                                size={17}
                                className="text-purple-500"
                            />

                            <h4 className="text-sm font-semibold">
                                Project Overview
                            </h4>
                        </div>

                        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap break-words">
                            {result.summary}
                        </p>
                    </div>

                    {/* Risks and Next Steps */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                        {/* Risks */}
                        <div className="min-w-0 rounded-xl border border-amber-200 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-500/5 p-4">

                            <div className="flex items-center gap-2 mb-3">
                                <AlertTriangle
                                    size={18}
                                    className="shrink-0 text-amber-600 dark:text-amber-400"
                                />

                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                                    Risks
                                </h4>
                            </div>

                            {result.risks?.length > 0 ? (
                                <ul className="space-y-2 list-disc pl-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                    {result.risks.map((item, i) => (
                                        <li key={i} className="break-words">
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-zinc-500">
                                    No risks identified.
                                </p>
                            )}
                        </div>

                        {/* Next Steps */}
                        <div className="min-w-0 rounded-xl border border-blue-200 dark:border-blue-500/20 bg-blue-50/50 dark:bg-blue-500/5 p-4">

                            <div className="flex items-center gap-2 mb-3">
                                <ListChecks
                                    size={18}
                                    className="shrink-0 text-blue-600 dark:text-blue-400"
                                />

                                <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                                    Next Steps
                                </h4>
                            </div>

                            {result.nextSteps?.length > 0 ? (
                                <ul className="space-y-2 list-disc pl-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                    {result.nextSteps.map((item, i) => (
                                        <li key={i} className="break-words">
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-zinc-500">
                                    No next steps available.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!result && !loading && (
                <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 sm:p-8 text-center">

                    <Sparkles
                        size={28}
                        className="mx-auto mb-3 text-purple-500"
                    />

                    <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        Generate your project insights
                    </h4>

                    <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                        AI will analyze your tasks, identify potential risks,
                        and suggest the next steps.
                    </p>

                    {tasks.length === 0 && (
                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                            Add some tasks to your project first.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
