import { useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { api } from "../api";

// For Risk Checking 
const USE_SAMPLE = false;

const SAMPLE = {
    level: "HIGH",
    openTasks: 12,
    overdueTasks: 3,
    daysLeft: 4,
    summary: "The team needs to finish 3 tasks a day but is currently finishing about 1.",
    suggestions: ["Finish the overdue tasks first", "Move low priority tasks to a later date"],
};

const STYLES = {
    LOW: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    MEDIUM: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    HIGH: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
};

export default function RiskAlert({ projectId }) {
    const [risk, setRisk] = useState(null);
    const [loading, setLoading] = useState(false);

    const checkRisk = async () => {
        setLoading(true);
        try {
            setRisk(USE_SAMPLE ? SAMPLE : await api(`/projects/${projectId}/risk`));
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="my-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-amber-500" />
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white">AI Risk Alert</h2>
                    {risk && (
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${STYLES[risk.level]}`}>
                            {risk.level} RISK
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={checkRisk}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                    {loading ? "Checking..." : risk ? "Check again" : "Check risk"}
                </button>
            </div>

            {risk && (
                <div className="page-enter mt-4 space-y-3 text-sm text-gray-700 dark:text-zinc-300">
                    <div className="flex flex-wrap gap-4 text-xs text-gray-500 dark:text-zinc-400">
                        <span>{risk.openTasks} open tasks</span>
                        <span>{risk.overdueTasks} overdue</span>
                        <span>
                            {risk.daysLeft == null
                                ? "No end date"
                                : risk.daysLeft < 0
                                  ? `${-risk.daysLeft} days past deadline`
                                  : `${risk.daysLeft} days left`}
                        </span>
                    </div>

                    <p>{risk.summary}</p>

                    {risk.suggestions?.length > 0 && (
                        <ul className="list-disc space-y-1 pl-5">
                            {risk.suggestions.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}