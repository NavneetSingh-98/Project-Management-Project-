import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    AlertCircle,
    Sparkles,
    Search,
    Lightbulb,
    Users,
    CheckCircle2,
    Clock,
    X,
    Loader2,
    BookOpen,
    MessageCircle,
    RefreshCw,
    ChevronDown,
    ThumbsUp,
    ArrowRight,
} from "lucide-react";

import { api } from "../api";

// Must match the closing animation time below
const CLOSE_DURATION = 180;

const animationStyles = `
    @keyframes stuck-fade-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes stuck-fade-out { from { opacity: 1; } to { opacity: 0; } }
    @keyframes stuck-pop-in {
        from { opacity: 0; transform: translateY(16px) scale(0.96); }
        to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes stuck-pop-out {
        from { opacity: 1; transform: translateY(0) scale(1); }
        to { opacity: 0; transform: translateY(10px) scale(0.97); }
    }

    .stuck-overlay-in { animation: stuck-fade-in 220ms ease-out both; }
    .stuck-overlay-out { animation: stuck-fade-out 180ms ease-in both; }
    .stuck-card-in { animation: stuck-pop-in 280ms cubic-bezier(0.16, 1, 0.3, 1) both; }
    .stuck-card-out { animation: stuck-pop-out 180ms ease-in both; }
    .stuck-section-in { animation: stuck-pop-in 300ms cubic-bezier(0.16, 1, 0.3, 1) both; }

    @media (prefers-reduced-motion: reduce) {
        .stuck-overlay-in, .stuck-overlay-out,
        .stuck-card-in, .stuck-card-out,
        .stuck-section-in { animation: none; }
    }
`;

const ImStuckButton = ({ tasks = [] }) => {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);

    const [problem, setProblem] = useState("");
    const [solution, setSolution] = useState("");

    const [helpRequestId, setHelpRequestId] = useState(null);
    const [results, setResults] = useState(null);

    const [loading, setLoading] = useState(false);
    const [supportLoading, setSupportLoading] = useState(false);
    const [resolveLoading, setResolveLoading] = useState(false);

    const [error, setError] = useState("");
    const [showDialog, setShowDialog] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [searchCompleted, setSearchCompleted] = useState(false);
    const [supportSent, setSupportSent] = useState(false);
    const [resolved, setResolved] = useState(false);

    const closeTimer = useRef(null);

    // Clear the timer if the component is removed
    useEffect(() => () => clearTimeout(closeTimer.current), []);

    // Stop the page behind from scrolling while the popup is open
    useEffect(() => {
        if (!showDialog) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [showDialog]);

    const availableTasks = tasks.filter(
        (task) => task.status !== "DONE"
    );

    const similarSolutions =
        results?.similarSolutions || results?.solutions || [];

    const recommendedTeammate =
        results?.recommendedTeammate || results?.recommendation || null;

    const aiSuggestion = results?.aiSuggestion || "";

    const openDialog = () => {
        if (!selectedTask) {
            setError("Please select a task first.");
            return;
        }

        clearTimeout(closeTimer.current);
        setIsClosing(false);
        setError("");
        setDropdownOpen(false);
        setShowDialog(true);
    };

    // Play the closing animation, then remove the popup
    const animateClose = (afterClose) => {
        setIsClosing(true);
        clearTimeout(closeTimer.current);

        closeTimer.current = setTimeout(() => {
            setShowDialog(false);
            setIsClosing(false);
            afterClose?.();
        }, CLOSE_DURATION);
    };

    const closeDialog = () => {
        if (loading || supportLoading || resolveLoading) return;
        animateClose();
    };

    const resetForm = () => {
        animateClose(() => {
            setProblem("");
            setSolution("");
            setResults(null);
            setHelpRequestId(null);
            setError("");
            setSearchCompleted(false);
            setSupportSent(false);
            setResolved(false);
        });
    };

    const handleFindSolution = async () => {
        if (!selectedTask) {
            setError("Please select a task first.");
            return;
        }

        if (!problem.trim()) {
            setError("Please describe the problem you are facing.");
            return;
        }

        if (problem.trim().length > 5000) {
            setError("Problem description cannot exceed 5000 characters.");
            return;
        }

        setLoading(true);
        setError("");
        setResults(null);
        setSearchCompleted(false);

        try {
            const blockerResponse = await api("/help/stuck", {
                method: "POST",
                body: {
                    taskId: selectedTask.id,
                    problem: problem.trim(),
                },
            });

            const requestId =
                blockerResponse?.id || blockerResponse?._id;

            if (!requestId) {
                throw new Error(
                    "Help request was created, but no request ID was returned."
                );
            }

            setHelpRequestId(requestId);

            const searchResponse = await api("/help/search", {
                method: "POST",
                body: {
                    helpRequestId: requestId,
                    taskId: selectedTask.id,
                    problem: problem.trim(),
                },
            });

            setResults(searchResponse);
            setSearchCompleted(true);

        } catch (err) {
            setError(err.message || "Unable to find a solution.");
        } finally {
            setLoading(false);
        }
    };

    const handleRequestSupport = async () => {
        if (!helpRequestId || !recommendedTeammate) return;

        const userId =
            recommendedTeammate.userId || recommendedTeammate.id;

        if (!userId) {
            setError("Teammate information is incomplete.");
            return;
        }

        setSupportLoading(true);
        setError("");

        try {
            await api(`/help/${helpRequestId}/request-support`, {
                method: "POST",
                body: { userId },
            });

            setSupportSent(true);

        } catch (err) {
            setError(err.message || "Unable to request teammate support.");
        } finally {
            setSupportLoading(false);
        }
    };

    const handleResolve = async () => {
        if (!helpRequestId) return;

        if (!solution.trim()) {
            setError("Please enter the solution before resolving.");
            return;
        }

        if (solution.trim().length > 10000) {
            setError("Solution cannot exceed 10000 characters.");
            return;
        }

        setResolveLoading(true);
        setError("");

        try {
            await api(`/help/${helpRequestId}/resolve`, {
                method: "POST",
                body: {
                    solution: solution.trim(),
                },
            });

            setResolved(true);

        } catch (err) {
            setError(err.message || "Unable to resolve this request.");
        } finally {
            setResolveLoading(false);
        }
    };

    return (
        <>
            {/* TASK SELECTOR + I'M STUCK BUTTON */}

            <div className="relative flex w-full flex-nowrap items-center gap-2">

                {/* SELECT TASK */}

                <div className="relative min-w-0 flex-1">
                    <button
                        type="button"
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="box-border inline-flex h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-900 outline-none transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                        <span className="flex min-w-0 items-center gap-2">
                            <Search size={15} className="shrink-0" />

                            <span className="truncate">
                                {selectedTask?.title || "Select Task"}
                            </span>
                        </span>

                        <ChevronDown
                            size={14}
                            className={`shrink-0 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                        />
                    </button>

                    {dropdownOpen && (
                        <div className="stuck-section-in absolute left-0 top-full z-50 mt-2 max-h-60 w-64 max-w-[85vw] overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">

                            {availableTasks.length === 0 ? (
                                <p className="p-3 text-sm text-gray-500">
                                    No available tasks.
                                </p>
                            ) : (
                                availableTasks.map((task) => (
                                    <button
                                        key={task.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedTask(task);
                                            setDropdownOpen(false);
                                            setError("");
                                        }}
                                        className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                                            selectedTask?.id === task.id
                                                ? "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                                                : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                                        }`}
                                    >
                                        <span className="block truncate font-medium">
                                            {task.title}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* I'M STUCK BUTTON */}

                <button
                    type="button"
                    onClick={openDialog}
                    disabled={!selectedTask}
                    className="box-border inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-600 outline-none transition hover:border-red-300 hover:bg-red-100 hover:text-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 dark:hover:border-red-800 dark:hover:bg-red-950/50"
                >
                    <AlertCircle size={15} />
                    <span>I'm Stuck</span>
                </button>
            </div>

            {error && !showDialog && (
                <p className="mt-2 text-xs text-red-500">
                    {error}
                </p>
            )}

            <style>{animationStyles}</style>

            {/* SMART BLOCKER DIALOG */}

            {showDialog && createPortal(
                <div
                    className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm ${
                        isClosing ? "stuck-overlay-out pointer-events-none" : "stuck-overlay-in"
                    }`}
                >

                    <div
                        className={`flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900 ${
                            isClosing ? "stuck-card-out" : "stuck-card-in"
                        }`}
                    >

                        {/* HEADER */}

                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">

                            <div className="flex items-center gap-2.5">
                                <div className="rounded-lg bg-violet-100 p-1.5 dark:bg-violet-950">
                                    <Sparkles
                                        size={18}
                                        className="text-violet-600 dark:text-violet-300"
                                    />
                                </div>

                                <div>
                                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                                        Smart Blocker Assistant
                                    </h2>

                                    <p className="text-[11px] text-gray-500">
                                        Get AI assistance and team solutions
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={closeDialog}
                                disabled={loading || supportLoading || resolveLoading}
                                className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* CONTENT */}

                        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">

                            {/* SELECTED TASK */}

                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5 dark:border-gray-700 dark:bg-gray-800/50">
                                <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-gray-500">
                                    Selected task
                                </p>

                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {selectedTask?.title}
                                </p>
                            </div>

                            {/* PROBLEM INPUT */}

                            {!searchCompleted && (
                                <div>
                                    <div className="mb-2 flex items-center gap-2">
                                        <AlertCircle
                                            size={15}
                                            className="text-red-500"
                                        />

                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                            What problem are you facing?
                                        </h3>
                                    </div>

                                    <textarea
                                        value={problem}
                                        onChange={(e) => {
                                            setProblem(e.target.value);
                                            setError("");
                                        }}
                                        placeholder="Describe your issue in detail..."
                                        rows={4}
                                        maxLength={5000}
                                        className="w-full resize-none rounded-lg border border-gray-200 bg-white p-2.5 text-sm text-gray-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:focus:ring-violet-950"
                                    />

                                    <div className="mt-1 flex justify-between text-[11px] text-gray-400">
                                        <span>
                                            Include error messages if possible.
                                        </span>

                                        <span>
                                            {problem.length}/5000
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleFindSolution}
                                        disabled={loading || !problem.trim()}
                                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 size={14} className="animate-spin" />
                                                Finding solutions...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={14} />
                                                Find Solution
                                                <ArrowRight size={14} />
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* LOADING MESSAGE */}

                            {loading && (
                                <div className="stuck-section-in rounded-lg border border-violet-200 bg-violet-50 p-4 text-center dark:border-violet-900 dark:bg-violet-950/30">
                                    <Loader2
                                        size={24}
                                        className="mx-auto mb-2 animate-spin text-violet-600"
                                    />

                                    <p className="text-sm font-medium text-gray-800 dark:text-white">
                                        Analyzing your problem...
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                        Searching previous solutions and generating AI suggestions.
                                    </p>
                                </div>
                            )}

                            {/* SEARCH RESULTS */}

                            {searchCompleted && (
                                <div className="stuck-section-in space-y-4">
                                    <div>
                                        <div className="mb-2 flex items-center gap-2">
                                            <AlertCircle size={15} className="text-red-500" />

                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                Your problem
                                            </h3>
                                        </div>

                                        <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                            {problem}
                                        </p>
                                    </div>

                                    {/* SIMILAR SOLUTIONS */}

                                    <div>
                                        <div className="mb-2.5 flex items-center gap-2">
                                            <BookOpen size={16} className="text-blue-500" />

                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                Similar solutions
                                            </h3>

                                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                {similarSolutions.length}
                                            </span>
                                        </div>

                                        {similarSolutions.length > 0 ? (
                                            <div className="space-y-2.5">
                                                {similarSolutions.map((item, index) => (
                                                    <div
                                                        key={item.id || item._id || index}
                                                        className="rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                                                    >
                                                        <div className="mb-2 flex items-start justify-between gap-2">
                                                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                                                {item.problem || item.title}
                                                            </p>

                                                            <span className="shrink-0 rounded-full bg-green-100 px-2 py-1 text-[10px] font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
                                                                {Math.round((item.similarity || 0) * 100)}% match
                                                            </span>
                                                        </div>

                                                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                                                            {item.solution}
                                                        </p>

                                                        {item.solvedByName && (
                                                            <p className="mt-2 flex items-center gap-1 text-[11px] text-gray-500">
                                                                <CheckCircle2 size={12} />
                                                                Solved by {item.solvedByName}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="rounded-lg border border-dashed border-gray-300 p-4 text-center dark:border-gray-700">
                                                <Search size={22} className="mx-auto mb-2 text-gray-400" />

                                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    No similar solutions found
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Your saved solution can help other team members in the future.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* RECOMMENDED TEAMMATE */}

                                    {recommendedTeammate && (
                                        <div>
                                            <div className="mb-2.5 flex items-center gap-2">
                                                <Users size={16} className="text-indigo-500" />

                                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    Recommended teammate
                                                </h3>
                                            </div>

                                            <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900 dark:bg-indigo-950/30">
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <div>
                                                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                                            {recommendedTeammate.name}
                                                        </p>

                                                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                                                            Has solved{" "}
                                                            {recommendedTeammate.similarProblemsSolved ?? 0}{" "}
                                                            similar problems
                                                        </p>

                                                        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                                                            <Clock size={12} />
                                                            {recommendedTeammate.activeTasks ?? 0} active tasks
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={handleRequestSupport}
                                                        disabled={supportLoading || supportSent}
                                                        className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                                    >
                                                        {supportLoading ? (
                                                            <Loader2 size={13} className="animate-spin" />
                                                        ) : supportSent ? (
                                                            <CheckCircle2 size={13} />
                                                        ) : (
                                                            <MessageCircle size={13} />
                                                        )}

                                                        {supportSent ? "Request Saved" : "Request Help"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* AI SUGGESTION */}

                                    <div>
                                        <div className="mb-2.5 flex items-center gap-2">
                                            <Lightbulb size={16} className="text-amber-500" />

                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                AI suggested solution
                                            </h3>
                                        </div>

                                        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                                            {aiSuggestion ? (
                                                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                                                    {aiSuggestion}
                                                </p>
                                            ) : (
                                                <p className="text-sm text-gray-500">
                                                    No AI suggestion is available right now.
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* RESOLVE REQUEST */}

                                    {!resolved ? (
                                        <div>
                                            <div className="mb-2 flex items-center gap-2">
                                                <ThumbsUp size={16} className="text-green-600" />

                                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    Did you solve the problem?
                                                </h3>
                                            </div>

                                            <textarea
                                                value={solution}
                                                onChange={(e) => setSolution(e.target.value)}
                                                placeholder="Describe how you solved this problem..."
                                                rows={3}
                                                maxLength={10000}
                                                className="w-full resize-none rounded-lg border border-gray-200 bg-white p-2.5 text-sm text-gray-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:focus:ring-violet-950"
                                            />

                                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                                                <span className="text-[11px] text-gray-400">
                                                    {solution.length}/10000 characters
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={handleResolve}
                                                    disabled={resolveLoading || !solution.trim()}
                                                    className="inline-flex items-center gap-1.5 rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {resolveLoading ? (
                                                        <Loader2 size={13} className="animate-spin" />
                                                    ) : (
                                                        <CheckCircle2 size={13} />
                                                    )}

                                                    Save Solution
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="stuck-section-in rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
                                            <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                                                <CheckCircle2 size={18} />

                                                <p className="text-sm font-semibold">
                                                    Problem resolved successfully!
                                                </p>
                                            </div>

                                            <p className="mt-2 text-xs text-green-700 dark:text-green-400">
                                                Your solution has been saved to the team's knowledge base.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ERROR */}

                            {error && (
                                <div className="stuck-section-in rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                                    {error}
                                </div>
                            )}
                        </div>

                        {/* FOOTER */}

                        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-2.5 dark:border-gray-700">

                            <button
                                type="button"
                                onClick={closeDialog}
                                disabled={loading || supportLoading || resolveLoading}
                                className="text-xs text-gray-500 transition hover:text-gray-800 disabled:opacity-50 dark:hover:text-white"
                            >
                                Close
                            </button>

                            {searchCompleted && !resolved && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setResults(null);
                                        setHelpRequestId(null);
                                        setSolution("");
                                        setError("");
                                        setSupportSent(false);
                                        setSearchCompleted(false);
                                    }}
                                    className="inline-flex items-center gap-1.5 text-xs text-violet-600 transition hover:text-violet-700 dark:text-violet-400"
                                >
                                    <RefreshCw size={12} />
                                    Try another search
                                </button>
                            )}

                            {resolved && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-700"
                                >
                                    <CheckCircle2 size={13} />
                                    Done
                                </button>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default ImStuckButton;