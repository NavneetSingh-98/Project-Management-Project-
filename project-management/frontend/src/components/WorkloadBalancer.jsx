
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
    Activity,
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Loader2,
    RefreshCw,
    Scale,
    Search,
    Sparkles,
    Users,
    X,
    Zap,
    UserRound,
    BriefcaseBusiness,
} from "lucide-react";

import { api, loadWorkspaces } from "../api";

// Cache dashboard data between page navigations.
const workloadDashboardCache = new Map();

const notifySuccess = (message) => {
    toast.success(message, {
        duration: 4000,
        position: "top-center",
    });
};

const notifyError = (message) => {
    toast.error(message, {
        duration: 5000,
        position: "top-center",
    });
};

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase() || "U";

const getWorkloadColor = (percentage) => {
    if (percentage >= 100) return "bg-rose-400";
    if (percentage >= 80) return "bg-amber-400";
    if (percentage >= 50) return "bg-violet-400";
    return "bg-emerald-400";
};

const getStatus = (percentage) => {
    if (percentage >= 100) return "Overloaded";
    if (percentage >= 80) return "High workload";
    if (percentage >= 50) return "Balanced";
    return "Available";
};

const getStatusStyle = (percentage) => {
    if (percentage >= 100)
        return "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";

    if (percentage >= 80)
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";

    if (percentage >= 50)
        return "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300";

    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
};

const getTaskAssigneeId = (task) => {
    const assignee = task.assigneeId;

    if (assignee && typeof assignee === "object") {
        return assignee.id || assignee._id || assignee.userId;
    }

    return assignee;
};

const WorkloadBalancer = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const workspaceState = useSelector((state) => state.workspace);
    const theme = useSelector((state) => state.theme?.theme);
    const isDark = theme === "dark";

    const currentWorkspace = workspaceState?.currentWorkspace;
    const workspaces = workspaceState?.workspaces || [];

    const workspace =
        currentWorkspace && typeof currentWorkspace === "object"
            ? currentWorkspace
            : workspaces.find(
                (item) =>
                    item.id === currentWorkspace ||
                    item._id === currentWorkspace
            );

    const workspaceId = workspace?.id || workspace?._id;

    const [dashboard, setDashboard] = useState(
        () => workloadDashboardCache.get(workspaceId) || null
    );

    const [loading, setLoading] = useState(
        () => !workloadDashboardCache.has(workspaceId)
    );

    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [selectedTask, setSelectedTask] = useState(null);
    const [recommendations, setRecommendations] = useState([]);
    const [recommendationsLoading, setRecommendationsLoading] = useState(false);
    const [assigning, setAssigning] = useState(false);
    const [selectedAssignee, setSelectedAssignee] = useState("");

    const [selectedMember, setSelectedMember] = useState(null);

    // Load dashboard without showing the full-page spinner
    // when cached data is already available.
    const loadDashboard = useCallback(
        async (showRefresh = false) => {
            if (!workspaceId) {
                setDashboard(null);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            const cachedData = workloadDashboardCache.get(workspaceId);

            if (cachedData) {
                setDashboard(cachedData);
                setLoading(false);
            } else {
                setLoading(true);
            }

            if (showRefresh) {
                setRefreshing(true);
            }

            setError("");

            try {
                const data = await api(
                    `/workload/workspace/${workspaceId}`
                );

                workloadDashboardCache.set(workspaceId, data);
                setDashboard(data);
            } catch (err) {
                setError(
                    err.message || "Unable to load workload information."
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [workspaceId]
    );

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    // Collect tasks from all workspace projects.
    const tasks = useMemo(() => {
        const projects = workspace?.projects || [];

        return projects.flatMap((project) =>
            (project.tasks || []).map((task) => ({
                ...task,
                projectName: project.name || "Project",
                projectId:
                    task.projectId ||
                    project.id ||
                    project._id,
            }))
        );
    }, [workspace]);

    const members = dashboard?.members || [];

    const selectedMemberTasks = useMemo(() => {
        if (!selectedMember) return [];

        return tasks.filter((task) => {
            const assigneeId = getTaskAssigneeId(task);

            return (
                assigneeId != null &&
                String(assigneeId) === String(selectedMember.userId)
            );
        });
    }, [tasks, selectedMember]);

    const activeTasks = useMemo(
        () =>
            tasks.filter(
                (task) =>
                    String(task.status || "").toUpperCase() !== "DONE"
            ),
        [tasks]
    );

    const filteredTasks = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return activeTasks;

        return activeTasks.filter(
            (task) =>
                task.title?.toLowerCase().includes(query) ||
                task.projectName?.toLowerCase().includes(query)
        );
    }, [activeTasks, search]);

    const stats = useMemo(() => {
        const overloaded = members.filter(
            (member) => member.workloadPercentage >= 100
        ).length;

        const available = members.filter(
            (member) => member.workloadPercentage < 50
        ).length;

        return {
            totalMembers: dashboard?.totalMembers ?? members.length,
            totalTasks: dashboard?.totalTasks ?? tasks.length,
            activeTasks: dashboard?.activeTasks ?? activeTasks.length,
            completedTasks:
                dashboard?.completedTasks ??
                tasks.filter(
                    (task) =>
                        String(task.status || "").toUpperCase() === "DONE"
                ).length,
            overloaded,
            available,
        };
    }, [dashboard, members, tasks, activeTasks]);

    const openAssignment = async (task) => {
        setSelectedTask(task);
        setRecommendations([]);
        setSelectedAssignee("");
        setRecommendationsLoading(true);
        setError("");

        try {
            const result = await api(
                `/workload/recommendations/${task.id || task._id}`
            );

            const list = Array.isArray(result)
                ? result
                : result?.recommendations || [];

            setRecommendations(list);

            if (list.length > 0) {
                setSelectedAssignee(list[0].userId);
            }
        } catch (err) {
            const message =
                err.message || "Unable to load recommendations.";

            setError(message);
            notifyError(message);
        } finally {
            setRecommendationsLoading(false);
        }
    };

    const closeAssignment = () => {
        if (assigning) return;

        setSelectedTask(null);
        setRecommendations([]);
        setSelectedAssignee("");
    };

    const assignTask = async () => {
        if (!selectedTask || !selectedAssignee) return;

        setAssigning(true);
        setError("");

        try {
            const taskId = selectedTask.id || selectedTask._id;

            await api(`/workload/tasks/${taskId}/assignee`, {
                method: "PATCH",
                body: { assigneeId: selectedAssignee },
            });

            await Promise.all([
                dispatch(loadWorkspaces()),
                api(`/workload/workspace/${workspaceId}`).then((data) => {
                    workloadDashboardCache.set(workspaceId, data);
                    setDashboard(data);
                }),
            ]);

            setSelectedTask(null);
            setRecommendations([]);
            setSelectedAssignee("");

            notifySuccess("Task assigned successfully!");
        } catch (err) {
            const message =
                err.message || "Unable to assign this task.";

            setError(message);
            notifyError(message);
        } finally {
            setAssigning(false);
        }
    };

    const openMemberTasks = (member) => {
        setSelectedMember(member);
    };

    const closeMemberTasks = () => {
        setSelectedMember(null);
    };

    const openTaskDetails = (task) => {
        const taskId = task.id || task._id;
        const projectId = task.projectId;

        if (!taskId || !projectId) {
            notifyError("Task or project ID is missing.");
            return;
        }

        setSelectedMember(null);

        navigate(
            `/taskDetails?projectId=${encodeURIComponent(projectId)}&taskId=${encodeURIComponent(taskId)}`
        );
    };

    const averageWorkload = useMemo(() => {
        if (!members.length) return 0;

        return Math.round(
            members.reduce(
                (total, member) =>
                    total + (member.workloadPercentage || 0),
                0
            ) / members.length
        );
    }, [members]);

    const balancedMembers = members.filter(
        (member) =>
            member.workloadPercentage >= 50 &&
            member.workloadPercentage < 80
    ).length;

    const highWorkloadMembers = members.filter(
        (member) =>
            member.workloadPercentage >= 80 &&
            member.workloadPercentage < 100
    ).length;

    const cardClass =
        "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl";

    const headingClass =
        "font-semibold text-gray-900 dark:text-white";

    const mutedClass =
        "text-gray-600 dark:text-zinc-400";

    // Full-page loading only when no cached data exists.
    if (loading && !dashboard) {
        return (
            <div
                role="status"
                aria-label="Loading workload dashboard"
                className="flex min-h-[70vh] w-full flex-col items-center justify-center gap-3"
            >
                <div className="size-10 animate-spin rounded-full border-4 border-blue-600/30 border-t-blue-600" />

                <p className="text-sm text-gray-500 dark:text-zinc-400">
                    Loading workload dashboard...
                </p>
            </div>
        );
    }

    if (!workspaceId) {
        return (
            <div className="w-full max-w-6xl mx-auto min-h-[60vh] flex flex-col items-center justify-center text-center px-5">
                <BriefcaseBusiness className="w-10 h-10 text-gray-400 dark:text-zinc-500 mb-4" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    No workspace selected
                </h2>
                <p className="text-sm text-gray-600 dark:text-zinc-400 mt-2 max-w-sm">
                    Select a workspace to view its team workload and task distribution.
                </p>
            </div>
        );
    }

    if (error && !dashboard) {
        return (
            <div className="w-full max-w-6xl mx-auto">
                <div className={`${cardClass} p-5 sm:p-6`}>
                    <div className="flex items-center gap-3 text-rose-600">
                        <AlertCircle size={22} />
                        <h2 className="font-semibold">
                            Could not load workload dashboard
                        </h2>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-zinc-400 mt-3">
                        {error}
                    </p>

                    <button
                        onClick={() => loadDashboard()}
                        className="mt-5 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm hover:bg-violet-700 transition"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-w-0 max-w-6xl mx-auto space-y-6">

            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <Scale className="w-6 h-6 text-violet-600 dark:text-violet-400 shrink-0" />
                        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white break-words">
                            Workload Balancer
                        </h1>
                    </div>

                    <p className="text-gray-600 dark:text-zinc-300 text-base">
                        Monitor team capacity and distribute tasks more effectively.
                    </p>
                </div>

                <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-2">
                    <button
                        onClick={() => loadDashboard(true)}
                        disabled={refreshing}
                        className="flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Error message */}
            {error && (
                <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 rounded-lg text-sm text-rose-700 dark:text-rose-300">
                    <AlertCircle size={17} className="shrink-0 mt-0.5" />
                    <span className="min-w-0 break-words">{error}</span>
                    <button
                        onClick={() => setError("")}
                        className="ml-auto shrink-0"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    icon={<Users size={19} />}
                    label="Team members"
                    value={stats.totalMembers}
                    description="Workspace members"
                    iconStyle="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
                    cardClass={cardClass}
                />

                <StatCard
                    icon={<BriefcaseBusiness size={19} />}
                    label="Total tasks"
                    value={stats.totalTasks}
                    description={`${stats.completedTasks} completed`}
                    iconStyle="bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400"
                    cardClass={cardClass}
                />

                <StatCard
                    icon={<Activity size={19} />}
                    label="Active tasks"
                    value={stats.activeTasks}
                    description="Tasks not completed"
                    iconStyle="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                    cardClass={cardClass}
                />

                <StatCard
                    icon={<AlertCircle size={19} />}
                    label="Overloaded members"
                    value={stats.overloaded}
                    description={`${stats.available} members available`}
                    iconStyle="bg-rose-50 text-rose-500 dark:bg-rose-950/40 dark:text-rose-400"
                    cardClass={cardClass}
                />
            </div>

            {/* Workload overview */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-8">
                <div className={`xl:col-span-2 min-w-0 p-4 sm:p-5 ${cardClass}`}>
                    <div className="flex items-center justify-between gap-3 mb-5">
                        <div>
                            <h2 className={headingClass}>Team workload</h2>
                            <p className={`text-xs mt-1 ${mutedClass}`}>
                                Current workload distribution
                            </p>
                        </div>
                        <span className={`text-xs shrink-0 ${mutedClass}`}>
                            {members.length} members
                        </span>
                    </div>

                    {members.length === 0 ? (
                        <EmptyState message="No team workload data available yet." />
                    ) : (
                        <div className="space-y-5">
                            {members.map((member) => {
                                const percentage = Math.max(
                                    0,
                                    member.workloadPercentage || 0
                                );

                                return (
                                    <div key={member.userId} className="space-y-2">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <Avatar member={member} />
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-gray-800 dark:text-zinc-200 truncate">
                                                        {member.name || "Team member"}
                                                    </p>
                                                    <p className={`text-xs ${mutedClass}`}>
                                                        {member.totalTasks || 0} tasks
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-sm font-semibold text-gray-700 dark:text-zinc-200">
                                                    {percentage}%
                                                </p>
                                                <p className={`text-[11px] ${mutedClass}`}>
                                                    {getStatus(percentage)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${getWorkloadColor(percentage)}`}
                                                style={{
                                                    width: `${Math.min(percentage, 100)}%`,
                                                }}
                                            />
                                        </div>
                                        <div className={`flex justify-between gap-2 text-[11px] ${mutedClass}`}>
                                            <span>
                                                {member.workloadPoints || 0} workload points
                                            </span>
                                            <span>
                                                Capacity: {member.capacityPoints || 10}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Team capacity */}
                <div className={`min-w-0 p-4 sm:p-5 ${cardClass}`}>
                    <h2 className={headingClass}>Team capacity</h2>
                    <p className={`text-xs mt-1 ${mutedClass}`}>
                        Average workload across members
                    </p>

                    <div className="flex flex-col items-center justify-center py-7">
                        <div
                            className="w-36 h-36 sm:w-40 sm:h-40 rounded-full flex items-center justify-center"
                            style={{
                                background: `conic-gradient(#9185C5 ${Math.min(averageWorkload, 100)}%, ${isDark ? "#3f3f46" : "#F0EFF4"} 0%)`,
                            }}
                        >
                            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white dark:bg-zinc-900 flex flex-col items-center justify-center">
                                <span className="text-3xl font-semibold text-gray-900 dark:text-zinc-100">
                                    {averageWorkload}%
                                </span>
                                <span className={`text-xs ${mutedClass}`}>
                                    Average
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 border-t border-gray-100 dark:border-zinc-800 pt-4">
                        <CapacityRow color="bg-emerald-400" label="Available" value={stats.available} />
                        <CapacityRow color="bg-violet-400" label="Balanced / Moderate" value={balancedMembers} />
                        <CapacityRow color="bg-amber-400" label="High workload" value={highWorkloadMembers} />
                        <CapacityRow color="bg-rose-400" label="Overloaded" value={stats.overloaded} />
                    </div>
                </div>
            </div>

            {/* Workload insights */}
            <div className="bg-blue-50/70 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-xl p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 rounded-lg bg-white dark:bg-zinc-900 shrink-0">
                        <Sparkles size={18} className="text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h2 className={headingClass}>Workload insights</h2>
                        <p className={`text-xs ${mutedClass}`}>
                            Based on current team workload
                        </p>
                    </div>
                </div>

                {members.length === 0 ? (
                    <p className={`text-sm ${mutedClass}`}>
                        Workload insights will appear when team workload data is available.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {stats.overloaded > 0 && (
                            <Insight
                                icon={<AlertCircle size={17} />}
                                text={`${stats.overloaded} team member(s) have reached or exceeded their workload capacity. Consider redistributing some tasks.`}
                            />
                        )}

                        {stats.available > 0 && (
                            <Insight
                                icon={<Zap size={17} />}
                                text={`${stats.available} team member(s) have available capacity and may be suitable for new tasks.`}
                            />
                        )}

                        {stats.overloaded === 0 && stats.available === 0 && (
                            <Insight
                                icon={<CheckCircle2 size={17} />}
                                text="The team workload is relatively balanced. Continue monitoring task distribution."
                            />
                        )}

                        <Insight
                            icon={<Activity size={17} />}
                            text={`Average team workload is ${averageWorkload}%. Review individual workloads before assigning high-priority tasks.`}
                        />
                    </div>
                )}
            </div>

            {/* Team workload details */}
            <div className={`${cardClass} min-w-0 overflow-hidden`}>
                <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-zinc-800">
                    <h2 className={headingClass}>Team workload details</h2>
                    <p className={`text-xs mt-1 ${mutedClass}`}>
                        Click a team member to see their assigned tasks.
                    </p>
                </div>

                {members.length === 0 ? (
                    <EmptyState message="No team members found." />
                ) : (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-[700px] text-sm">
                            <thead className="bg-gray-50 dark:bg-zinc-800/70 text-gray-500 dark:text-zinc-400 text-xs">
                                <tr>
                                    <th className="text-left font-medium px-5 py-3">Member</th>
                                    <th className="text-center font-medium px-4 py-3">Total tasks</th>
                                    <th className="text-center font-medium px-4 py-3">To do</th>
                                    <th className="text-center font-medium px-4 py-3">In progress</th>
                                    <th className="text-center font-medium px-4 py-3">Completed</th>
                                    <th className="text-right font-medium px-5 py-3">Status</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                                {members.map((member) => (
                                    <tr
                                        key={member.userId}
                                        onClick={() => openMemberTasks(member)}
                                        onKeyDown={(event) => {
                                            if (
                                                event.key === "Enter" ||
                                                event.key === " "
                                            ) {
                                                event.preventDefault();
                                                openMemberTasks(member);
                                            }
                                        }}
                                        tabIndex={0}
                                        role="button"
                                        aria-label={`View tasks assigned to ${member.name || "team member"}`}
                                        className="cursor-pointer hover:bg-violet-50/70 dark:hover:bg-violet-950/20 focus:outline-none focus:bg-violet-50 dark:focus:bg-violet-950/20 transition-colors"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <Avatar member={member} />
                                                <div className="min-w-0">
                                                    <p className="font-medium text-gray-800 dark:text-zinc-200">
                                                        {member.name || "Team member"}
                                                    </p>
                                                    <p className="text-xs text-gray-400 dark:text-zinc-500">
                                                        {member.email || ""}
                                                    </p>
                                                    <p className="text-[11px] text-violet-600 dark:text-violet-400 mt-1">
                                                        Click to view tasks
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="text-center px-4 py-4 text-gray-700 dark:text-zinc-300">
                                            {member.totalTasks || 0}
                                        </td>
                                        <td className="text-center px-4 py-4 text-gray-600 dark:text-zinc-400">
                                            {member.todoTasks || 0}
                                        </td>
                                        <td className="text-center px-4 py-4 text-gray-600 dark:text-zinc-400">
                                            {member.inProgressTasks || 0}
                                        </td>
                                        <td className="text-center px-4 py-4 text-gray-600 dark:text-zinc-400">
                                            {member.completedTasks || 0}
                                        </td>

                                        <td className="text-right px-5 py-4">
                                            <span
                                                className={`inline-flex whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-medium ${getStatusStyle(member.workloadPercentage || 0)}`}
                                            >
                                                {getStatus(member.workloadPercentage || 0)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Smart task assignment */}
            <div className={`${cardClass} min-w-0 overflow-hidden`}>
                <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className={headingClass}>Smart task assignment</h2>
                        <p className={`text-xs mt-1 ${mutedClass}`}>
                            Find available team members for active tasks.
                        </p>
                    </div>

                    <div className="relative w-full sm:w-64 shrink-0">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search tasks..."
                            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-800 dark:text-zinc-200 placeholder:text-gray-400 dark:placeholder:text-zinc-500 rounded-lg outline-none focus:border-violet-400"
                        />
                    </div>
                </div>

                {filteredTasks.length === 0 ? (
                    <EmptyState
                        message={
                            activeTasks.length === 0
                                ? "There are no active tasks in this workspace."
                                : "No tasks match your search."
                        }
                    />
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                        {filteredTasks.map((task) => {
                            const assignee =
                                task.assignee?.name ||
                                task.assignee?.email ||
                                "Unassigned";

                            return (
                                <div
                                    key={task.id || task._id}
                                    className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-gray-50/70 dark:hover:bg-zinc-800/40"
                                >
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-sm font-medium text-gray-800 dark:text-zinc-200 break-words">
                                            {task.title || "Untitled task"}
                                        </h3>

                                        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs ${mutedClass}`}>
                                            <span>{task.projectName}</span>
                                            <span className="flex items-center gap-1">
                                                <UserRound size={12} />
                                                {assignee}
                                            </span>
                                            {task.priority && (
                                                <span>
                                                    Priority: {task.priority}
                                                </span>
                                            )}
                                            {task.due_date && (
                                                <span className="flex items-center gap-1">
                                                    <Clock size={12} />
                                                    {String(task.due_date).slice(0, 10)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => openAssignment(task)}
                                        className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition"
                                    >
                                        Find best member
                                        <ArrowRight size={15} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Member task details modal */}
            {selectedMember && (
                <div
                    className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeMemberTasks();
                        }
                    }}
                >
                    <div className="w-full max-w-2xl max-h-[90dvh] overflow-hidden bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col">

                        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <Avatar member={selectedMember} />
                                <div className="min-w-0">
                                    <h2 className="font-semibold text-gray-900 dark:text-white truncate">
                                        {selectedMember.name || "Team member"}
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                                        {selectedMember.email || "Assigned tasks"}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={closeMemberTasks}
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400"
                                aria-label="Close member details"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2 p-4 border-b border-gray-100 dark:border-zinc-800">
                            <div className="bg-gray-50 dark:bg-zinc-800 rounded-lg p-3">
                                <p className="text-xl font-semibold text-gray-900 dark:text-white">
                                    {selectedMemberTasks.length}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-zinc-400">
                                    Total tasks
                                </p>
                            </div>

                            <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg p-3">
                                <p className="text-xl font-semibold text-amber-600 dark:text-amber-400">
                                    {selectedMemberTasks.filter(
                                        (task) =>
                                            String(task.status).toUpperCase() === "IN_PROGRESS"
                                    ).length}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-zinc-400">
                                    In progress
                                </p>
                            </div>

                            <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-lg p-3">
                                <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                                    {selectedMemberTasks.filter(
                                        (task) =>
                                            String(task.status).toUpperCase() === "DONE"
                                    ).length}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-zinc-400">
                                    Completed
                                </p>
                            </div>
                        </div>

                        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Assigned Tasks
                                </h3>
                                <span className="text-xs text-gray-500 dark:text-zinc-400">
                                    {selectedMemberTasks.length} tasks
                                </span>
                            </div>

                            {selectedMemberTasks.length === 0 ? (
                                <div className="py-12 text-center">
                                    <BriefcaseBusiness
                                        size={32}
                                        className="mx-auto text-gray-300 dark:text-zinc-600 mb-3"
                                    />
                                    <p className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                                        No tasks assigned
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                        This member currently has no assigned tasks in this workspace.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {selectedMemberTasks.map((task) => {
                                        const status = String(
                                            task.status || "TODO"
                                        ).toUpperCase();

                                        const statusStyle = {
                                            DONE: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
                                            IN_PROGRESS: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
                                            TODO: "bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300",
                                        };

                                        return (
                                            <button
                                                key={task.id || task._id}
                                                type="button"
                                                onClick={() => openTaskDetails(task)}
                                                className="w-full text-left p-3 sm:p-4 rounded-xl border border-gray-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700 hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-all"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="text-sm font-medium text-gray-900 dark:text-zinc-100 break-words">
                                                            {task.title || "Untitled task"}
                                                        </h4>
                                                        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                                            {task.projectName}
                                                        </p>
                                                    </div>

                                                    <span
                                                        className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-medium ${
                                                            statusStyle[status] || statusStyle.TODO
                                                        }`}
                                                    >
                                                        {status === "IN_PROGRESS"
                                                            ? "In Progress"
                                                            : status === "DONE"
                                                            ? "Completed"
                                                            : "To Do"}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                                                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-zinc-400">
                                                        {task.priority && (
                                                            <span>
                                                                Priority: {task.priority}
                                                            </span>
                                                        )}
                                                        {(task.due_date || task.dueDate) && (
                                                            <span className="flex items-center gap-1">
                                                                <Clock size={12} />
                                                                {String(
                                                                    task.due_date || task.dueDate
                                                                ).slice(0, 10)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-400">
                                                        View task
                                                        <ArrowRight size={13} />
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-gray-100 dark:border-zinc-800 flex justify-end">
                            <button
                                onClick={closeMemberTasks}
                                className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Assignment modal */}
            {selectedTask && (
                <div
                    className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeAssignment();
                        }
                    }}
                >
                    <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl sm:rounded-2xl shadow-xl">
                        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-gray-100 dark:border-zinc-800">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <Sparkles size={18} className="text-violet-600 dark:text-violet-400 shrink-0" />
                                    <h2 className="font-semibold text-gray-900 dark:text-zinc-100">
                                        Recommended team members
                                    </h2>
                                </div>
                                <p className="text-xs text-gray-600 dark:text-zinc-400 mt-2 break-words">
                                    {selectedTask.title}
                                </p>
                            </div>

                            <button
                                onClick={closeAssignment}
                                disabled={assigning}
                                className="p-2 rounded-lg text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 shrink-0"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="p-4 sm:p-5">
                            {recommendationsLoading ? (
                                <div className="py-10 flex flex-col items-center gap-3 text-gray-500 dark:text-zinc-400">
                                    <Loader2 className="animate-spin text-violet-500" />
                                    <p className="text-sm">
                                        Finding suitable team members...
                                    </p>
                                </div>
                            ) : recommendations.length === 0 ? (
                                <EmptyState message="No assignment recommendations are available for this task." />
                            ) : (
                                <div className="space-y-3">
                                    {recommendations.map((member, index) => (
                                        <button
                                            key={member.userId}
                                            onClick={() =>
                                                setSelectedAssignee(member.userId)
                                            }
                                            className={`w-full text-left p-3 rounded-xl border transition ${
                                                selectedAssignee === member.userId
                                                    ? "border-violet-400 bg-violet-50/70 dark:border-violet-500 dark:bg-violet-950/30"
                                                    : "border-gray-200 dark:border-zinc-700 hover:border-gray-300 dark:hover:border-zinc-600"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Avatar member={member} />

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">
                                                            {member.name || "Team member"}
                                                        </p>
                                                        {index === 0 && (
                                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                                                                Best match
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1 break-words">
                                                        {member.reason || "Available workload capacity"}
                                                    </p>
                                                    <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
                                                        {member.activeTasks || 0} active tasks · {member.workloadPercentage || 0}% workload
                                                    </p>
                                                </div>

                                                <div
                                                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                                        selectedAssignee === member.userId
                                                            ? "border-violet-600 bg-violet-600"
                                                            : "border-gray-300 dark:border-zinc-600"
                                                    }`}
                                                >
                                                    {selectedAssignee === member.userId && (
                                                        <CheckCircle2 size={14} className="text-white" />
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-zinc-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3">
                            <button
                                onClick={closeAssignment}
                                disabled={assigning}
                                className="w-full sm:w-auto px-4 py-2.5 text-sm text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={assignTask}
                                disabled={
                                    assigning ||
                                    !selectedAssignee ||
                                    recommendationsLoading
                                }
                                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                            >
                                {assigning ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        Assigning...
                                    </>
                                ) : (
                                    "Assign task"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const StatCard = ({
    icon,
    label,
    value,
    description,
    iconStyle,
    cardClass,
}) => (
    <div className={`min-w-0 p-4 sm:p-5 ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                    {label}
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-zinc-100 mt-2">
                    {value}
                </p>
            </div>
            <div className={`p-3 rounded-xl shrink-0 ${iconStyle}`}>
                {icon}
            </div>
        </div>
        <p className="text-xs text-gray-500 dark:text-zinc-500 mt-3">
            {description}
        </p>
    </div>
);

const Avatar = ({ member }) => (
    member.image ? (
        <img
            src={member.image}
            alt={member.name || "Team member"}
            className="w-9 h-9 rounded-full object-cover shrink-0"
        />
    ) : (
        <div className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center text-xs font-semibold shrink-0">
            {getInitials(member.name)}
        </div>
    )
);

const CapacityRow = ({ color, label, value }) => (
    <div className="flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${color}`} />
            <span className="text-gray-600 dark:text-zinc-400">
                {label}
            </span>
        </div>
        <span className="font-medium text-gray-700 dark:text-zinc-300">
            {value}
        </span>
    </div>
);

const Insight = ({ icon, text }) => (
    <div className="flex items-start gap-2.5 p-3 bg-white/80 dark:bg-zinc-900/80 rounded-lg min-w-0">
        <span className="text-violet-600 dark:text-violet-400 mt-0.5 shrink-0">
            {icon}
        </span>
        <p className="text-xs leading-5 text-gray-600 dark:text-zinc-300">
            {text}
        </p>
    </div>
);

const EmptyState = ({ message }) => (
    <div className="py-10 px-5 text-center">
        <Users className="w-8 h-8 text-gray-300 dark:text-zinc-600 mx-auto mb-3" />
        <p className="text-sm text-gray-600 dark:text-zinc-400">
            {message}
        </p>
    </div>
);

export default WorkloadBalancer;
