import { format } from "date-fns";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AiDiscussionSummary from "../components/AiDiscussionSummary";
import MentionInput from "../components/MentionInput";
import MentionText from "../components/MentionText";
import { getMentionIds } from "../components/mentions";
import {
    CalendarIcon,
    MessageCircle,
    PenIcon,
    Send,
    UserRound,
    FolderKanban,
} from "lucide-react";
import { api, normalizeComment, runAction } from "../api";
import TaskAttachments from "../components/TaskAttachments";
import TaskCommits from "../components/TaskCommits";

// Placeholder bubbles shown while comments load
const CommentSkeleton = () => (
    <div role="status" aria-label="Loading comments" className="flex animate-pulse flex-col gap-4">
        {["justify-start", "justify-end", "justify-start"].map((side, i) => (
            <div key={i} className={`flex ${side}`}>
                <div className="w-3/4 max-w-sm rounded-xl border border-gray-200 p-3 dark:border-zinc-800">
                    <div className="mb-3 flex items-center gap-2">
                        <div className="size-6 rounded-full bg-gray-200 dark:bg-zinc-700" />
                        <div className="h-3 w-24 rounded bg-gray-200 dark:bg-zinc-700" />
                    </div>
                    <div className="mb-2 h-3 w-full rounded bg-gray-200 dark:bg-zinc-700" />
                    <div className="h-3 w-2/3 rounded bg-gray-200 dark:bg-zinc-700" />
                </div>
            </div>
        ))}
    </div>
);

const TaskDetails = () => {
    const [searchParams] = useSearchParams();

    const projectId = searchParams.get("projectId");
    const taskId = searchParams.get("taskId");

    const { user, currentWorkspace } = useSelector((state) => state.workspace);

    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [posting, setPosting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [assigning, setAssigning] = useState(false);
    const dispatch = useDispatch();

    const project = currentWorkspace?.projects?.find((p) => p.id === projectId);
    const task = project?.tasks?.find((t) => t.id === taskId);

    // People who can be mentioned
    const members = (project?.members ?? [])
        .map((m) => m.user ?? m)
        .filter((m) => m?.id && m?.name)
        .map((m) => ({ id: m.id, name: m.name, image: m.image }));

    // You can't mention yourself
    const mentionable = members.filter((m) => m.id !== user?.id);

    // An empty value means "unassign"
    const handleAssign = async (assigneeId) => {
        setAssigning(true);
        await runAction(dispatch, () => api(`/tasks/${taskId}`, { method: "PATCH", body: { assigneeId } }), "Assignee updated");
        setAssigning(false);
    };

    const fetchComments = async () => {
        try {
            const data = await api(`/tasks/${taskId}/comments`);
            setComments(data.map(normalizeComment));
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddComment = async () => {
        if (!newComment.trim() || posting) return;

        setPosting(true);

        try {
            const content = newComment.trim();
            const saved = await api(`/tasks/${taskId}/comments`, {
                method: "POST",
                body: { content, mentions: getMentionIds(content, mentionable) },
            });

            setComments((prev) => [...prev.filter((c) => c.id !== saved.id), normalizeComment(saved)]);
            setNewComment("");
            toast.success("Comment added.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setPosting(false);
        }
    };

    useEffect(() => {
        setComments([]);
        if (!taskId) return;
        setLoading(true);
        fetchComments();
        window.addEventListener("data-changed", fetchComments);
        return () => window.removeEventListener("data-changed", fetchComments);
    }, [taskId]);

    if (!task) {
        return <div className="w-full px-4 py-6 text-sm text-red-500">Task not found.</div>;
    }

    return (
        <main className="w-full min-w-0 max-w-full overflow-x-hidden py-2 sm:px-3 sm:py-4">
            <div className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">

                {/* LEFT SECTION - COMMENTS */}
                <section className="order-2 w-full min-w-0 lg:order-1 lg:col-span-7">
                    <div className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:h-[calc(100dvh-130px)] lg:min-h-[550px]">

                        {/* Header */}
                        <div className="flex min-w-0 items-center justify-between gap-2 border-b border-gray-200 px-3 py-4 sm:px-5 dark:border-zinc-800">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10">
                                    <MessageCircle className="size-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-white">Task Discussion</h2>
                                    <p className="truncate text-xs text-gray-500 dark:text-zinc-500">Collaborate with your team</p>
                                </div>
                            </div>
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                                {loading ? "Loading..." : `${comments.length} ${comments.length === 1 ? "Comment" : "Comments"}`}
                            </span>
                        </div>

                        <AiDiscussionSummary key={taskId} comments={comments} />

                        {/* Comments List */}
                        <div className="min-h-[220px] max-h-[60dvh] flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:max-h-none">
                            {loading ? (
                                <CommentSkeleton />
                            ) : comments.length > 0 ? (
                                <div className="flex min-w-0 flex-col gap-4">
                                    {comments.map((comment) => (
                                        <div key={comment.id} className={`flex w-full min-w-0 ${comment.user?.id === user?.id ? "justify-end" : "justify-start"}`}>
                                            <div
                                                className={`min-w-0 max-w-[90%] sm:max-w-[80%] rounded-xl border p-3 ${
                                                    comment.user?.id === user?.id
                                                        ? "border-blue-100 bg-blue-50 dark:border-blue-500/20 dark:bg-blue-500/10"
                                                        : "border-gray-200 bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800"
                                                }`}
                                            >
                                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                                    <img src={comment.user?.image} alt="avatar" className="size-6 shrink-0 rounded-full object-cover bg-zinc-200 dark:bg-zinc-700" />
                                                    <span className="min-w-0 text-xs font-semibold text-gray-900 dark:text-white [overflow-wrap:anywhere]">
                                                        {comment.user?.name || "User"}
                                                    </span>
                                                    <span className="text-[10px] text-gray-400 dark:text-zinc-500">
                                                        {format(new Date(comment.createdAt), "dd MMM yyyy, HH:mm")}
                                                    </span>
                                                </div>
                                                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-zinc-300 [overflow-wrap:anywhere]">
                                                    <MentionText text={comment.content ?? ""} members={members} />
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex min-h-[200px] flex-col items-center justify-center px-4 text-center">
                                    <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-zinc-800">
                                        <MessageCircle className="size-6 text-gray-400" />
                                    </div>
                                    <h3 className="text-sm font-medium text-gray-800 dark:text-zinc-200">No comments yet</h3>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-zinc-500">Start a conversation with your team.</p>
                                </div>
                            )}
                        </div>

                        {/* Comment Input */}
                        <div className="w-full min-w-0 border-t border-gray-200 p-3 sm:p-4 dark:border-zinc-800">
                            <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
                                <div className="w-full min-w-0 flex-1">
                                    <MentionInput
                                        value={newComment}
                                        onChange={setNewComment}
                                        members={mentionable}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                                e.preventDefault();
                                                handleAddComment();
                                            }
                                        }}
                                        placeholder="Write a comment... use @ to mention"
                                        disabled={posting}
                                        className="block w-full min-w-0 resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-base sm:text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-500"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAddComment}
                                    disabled={!newComment.trim() || posting}
                                    className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    <Send className="size-4 shrink-0" />
                                    <span>{posting ? "Posting..." : "Post"}</span>
                                </button>
                            </div>
                            <p className="mt-2 hidden sm:block text-[10px] text-gray-400 dark:text-zinc-600">
                                Press Enter to post · Shift + Enter for a new line
                            </p>
                        </div>
                    </div>
                </section>

                {/* RIGHT SECTION - TASK AND PROJECT */}
                <aside className="order-1 flex w-full min-w-0 flex-col gap-4 sm:gap-5 lg:order-2 lg:col-span-5">

                    {/* Task Details */}
                    <div className="w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-500/10">
                                <FolderKanban className="size-4 text-violet-600 dark:text-violet-400" />
                            </div>
                            <span className="text-xs font-medium text-gray-500 dark:text-zinc-500">Task Overview</span>
                        </div>

                        <h1 className="text-base font-semibold leading-relaxed text-gray-900 dark:text-white sm:text-lg [overflow-wrap:anywhere]">
                            {task.title}
                        </h1>

                        {/* Task Badges */}
                        <div className="mt-3 flex flex-wrap gap-2">
                            <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {task.status?.replaceAll("_", " ")}
                            </span>
                            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                                {task.type}
                            </span>
                            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                                {task.priority}
                            </span>
                        </div>

                        {/* Description */}
                        {task.description && (
                            <>
                                <hr className="my-4 border-gray-200 dark:border-zinc-800" />
                                <h3 className="mb-2 text-xs font-semibold text-gray-800 dark:text-zinc-200">Description</h3>
                                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-zinc-400 [overflow-wrap:anywhere]">
                                    {task.description}
                                </p>
                            </>
                        )}

                        <hr className="my-4 border-gray-200 dark:border-zinc-800" />

                        {/* Assignee and Due Date */}
                        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                                    {task.assignee?.image ? (
                                        <img src={task.assignee.image} alt="avatar" className="size-full object-cover" />
                                    ) : (
                                        <UserRound className="size-4 text-zinc-500" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <label htmlFor="assignee" className="block text-xs text-gray-600 dark:text-zinc-300">Assigned To</label>
                                    <select
                                        id="assignee"
                                        value={task.assignee?.id || ""}
                                        onChange={(e) => handleAssign(e.target.value)}
                                        disabled={assigning}
                                        className="mt-1 w-full min-w-0 rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                    >
                                        <option value="">Unassigned</option>
                                        {members.map((m) => (
                                            <option key={m.id} value={m.id}>{m.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                                    <CalendarIcon className="size-4 text-zinc-500" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-500">Due Date</p>
                                    <p className="text-xs font-medium text-gray-800 dark:text-zinc-200">
                                        {task.due_date ? format(new Date(task.due_date), "dd MMM yyyy") : "Not set"}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Task Attachments (the component has its own card) */}
                    <TaskAttachments />

                    <TaskCommits key={task.id} taskId={task.id} />

                    {/* Project Details */}
                    {project && (
                        <div className="w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-500/10">
                                    <PenIcon className="size-4 text-violet-600 dark:text-violet-400" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Project Details</h2>
                                    <p className="text-[11px] text-gray-500 dark:text-zinc-500">Project information</p>
                                </div>
                            </div>

                            <h3 className="text-sm font-medium text-gray-900 dark:text-zinc-100 [overflow-wrap:anywhere]">
                                {project.name}
                            </h3>

                            {/* Start Date */}
                            <div className="mt-4 rounded-lg bg-gray-50 p-3 dark:bg-zinc-800/70">
                                <p className="text-xs text-gray-500 dark:text-zinc-400">Project Start Date</p>
                                <p className="mt-1 text-sm font-medium text-gray-800 dark:text-zinc-200">
                                    {project.start_date ? format(new Date(project.start_date), "dd MMM yyyy") : "Not set"}
                                </p>
                            </div>

                            {/* Project Stats */}
                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                                <div className="min-w-0 rounded-lg border border-gray-200 p-3 dark:border-zinc-800">
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-500">Status</p>
                                    <p className="mt-1 text-xs font-semibold text-gray-800 dark:text-zinc-200 [overflow-wrap:anywhere]">
                                        {project.status?.replaceAll("_", " ")}
                                    </p>
                                </div>
     {/* For Priority  */}
                                <div className="min-w-0 rounded-lg border border-gray-200 p-3 dark:border-zinc-800">
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-500">Priority</p>
                                    <p className="mt-1 text-xs font-semibold text-gray-800 dark:text-zinc-200">
                                        {project.priority}
                                    </p>
                                </div>

                                <div className="col-span-2 min-w-0 rounded-lg border border-gray-200 p-3 dark:border-zinc-800 sm:col-span-1 lg:col-span-2 xl:col-span-1">
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-500">Progress</p>
                                    <p className="mt-1 text-xs font-semibold text-gray-800 dark:text-zinc-200">
                                        {project.progress || 0}%
                                    </p>
                                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
                                        <div
                                            className="h-full rounded-full bg-violet-600 transition-all"
                                            style={{ width: `${Math.min(100, Math.max(0, Number(project.progress) || 0))}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </aside>
            </div>
        </main>
    );
};

export default TaskDetails;