import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    X,
    Settings2,
    GripVertical,
    Eye,
    EyeOff,
    RotateCcw,
    Check,
} from "lucide-react";

// Keep this the same as the list in Dashboard.jsx
const defaultWidgets = [
    { id: "stats", label: "Statistics Grid", visible: true },
    { id: "tasks", label: "My Tasks", visible: true },
    { id: "milestones", label: "Milestone Overview", visible: true },
    { id: "overview", label: "Project Overview", visible: true },
    { id: "activity", label: "Recent Activity", visible: true },
];

export default function CustomizeDashboard({
    isOpen,
    onClose,
    preferences,
    onSave,
}) {
    const [widgets, setWidgets] = useState(
        preferences?.length ? preferences : defaultWidgets
    );

    // Start from the saved preferences every time the popup opens
    useEffect(() => {
        if (isOpen) setWidgets(preferences?.length ? preferences : defaultWidgets);
    }, [isOpen, preferences]);

    if (!isOpen) return null;

    const toggleWidget = (id) => {
        setWidgets((prev) =>
            prev.map((widget) =>
                widget.id === id
                    ? { ...widget, visible: !widget.visible }
                    : widget
            )
        );
    };

    const resetWidgets = () => {
        setWidgets(defaultWidgets);
    };

    const moveWidget = (index, direction) => {
        const nextIndex = index + direction;

        if (nextIndex < 0 || nextIndex >= widgets.length) return;

        const updated = [...widgets];
        [updated[index], updated[nextIndex]] = [
            updated[nextIndex],
            updated[index],
        ];

        setWidgets(updated);
    };

    const handleSave = () => {
        onSave(widgets);
        onClose();
    };

    return createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">

                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 p-5 dark:border-zinc-800">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-violet-100 p-2 dark:bg-violet-500/10">
                            <Settings2 className="size-5 text-violet-600 dark:text-violet-400" />
                        </div>

                        <div>
                            <h2 className="font-semibold text-zinc-900 dark:text-white">
                                Customize Dashboard
                            </h2>
                            <p className="text-sm text-zinc-700 dark:text-zinc-300">
                                Personalize your workspace
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        <X className="size-5 text-zinc-500" />
                    </button>
                </div>

                {/* Widget List */}
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
                    <div className="mb-4">
                        <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-200">
                            Dashboard Widgets
                        </h3>
                        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                            Select the sections you want to display.
                            Use arrows to change their order.
                        </p>
                    </div>

                    {widgets.map((widget, index) => (
                        <div
                            key={widget.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3 transition-colors hover:border-violet-300 dark:border-zinc-800 dark:hover:border-violet-500/40"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <GripVertical className="size-4 shrink-0 text-zinc-400" />

                                <div>
                                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                                        {widget.label}
                                    </p>
                                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                                        {widget.visible ? "Visible" : "Hidden"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    disabled={index === 0}
                                    onClick={() => moveWidget(index, -1)}
                                    className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                                    aria-label={`Move ${widget.label} up`}
                                >
                                    ↑
                                </button>

                                <button
                                    type="button"
                                    disabled={index === widgets.length - 1}
                                    onClick={() => moveWidget(index, 1)}
                                    className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                                    aria-label={`Move ${widget.label} down`}
                                >
                                    ↓
                                </button>

                                <button
                                    type="button"
                                    onClick={() => toggleWidget(widget.id)}
                                    className={`rounded-lg p-2 ${
                                        widget.visible
                                            ? "bg-violet-100 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
                                            : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
                                    }`}
                                    aria-label={`${widget.visible ? "Hide" : "Show"} ${widget.label}`}
                                >
                                    {widget.visible
                                        ? <Eye className="size-4" />
                                        : <EyeOff className="size-4" />
                                    }
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-200 p-5 dark:border-zinc-800">
                    <button
                        onClick={resetWidgets}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    >
                        <RotateCcw className="size-4" />
                        Reset
                    </button>

                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-violet-700"
                    >
                        <Check className="size-4" />
                        Save Preferences
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}