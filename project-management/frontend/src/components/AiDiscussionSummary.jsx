import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "../api";

export default function AiDiscussionSummary({ comments }) {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);

 const summarize = async () => {
    setLoading(true);
    try {
        const data = await api("/ai/discussion", {
            method: "POST",
            body: {
                comments: comments.map((c) => ({
                    author: c.user?.name || "User",
                    content: c.content,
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
        <div className="border-b border-gray-200 dark:border-zinc-800 p-3 sm:px-5">
            <button type="button" onClick={summarize} disabled={loading || comments.length === 0} className="w-full sm:w-auto rounded-lg bg-purple-600 px-4 py-2 text-sm text-white disabled:opacity-50">
                {loading ? "Summarizing..." : "Summarize discussion"}
            </button>

            {result && (
                <div className="mt-3 max-h-40 overflow-y-auto text-sm break-words">
                    <p>{result.summary}</p>
                    {result.actions?.length > 0 && (
                        <>
                            <p className="mt-2 font-medium">Pending actions</p>
                            <ul className="list-disc pl-5 text-gray-600 dark:text-zinc-400">
                                {result.actions.map((action, i) => <li key={i}>{action}</li>)}
                            </ul>
                        </>
                    )}
                </div>
            )}
        </div>

    );
}