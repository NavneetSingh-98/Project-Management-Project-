
import { createPortal } from "react-dom";
import { AlertTriangle, X, LoaderCircle } from "lucide-react";

const ConfirmDialog = ({
    isOpen,
    title = "Confirm Delete",
    message = "Are you sure you want to delete this item?",
    onConfirm,
    onCancel,
    loading = false,
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !loading) {
                    onCancel?.();
                }
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900 sm:p-6 animate-in fade-in zoom-in-95 duration-150"
            >
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={loading}
                    aria-label="Close dialog"
                    className="absolute right-4 top-4 rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                    <X size={18} />
                </button>

                <div className="flex items-start gap-3 pr-7">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-500/10">
                        <AlertTriangle
                            size={22}
                            className="text-red-600 dark:text-red-400"
                        />
                    </div>

                    <div className="min-w-0 pt-1">
                        <h2
                            id="confirm-dialog-title"
                            className="break-words text-base font-semibold text-zinc-900 dark:text-white sm:text-lg"
                        >
                            {title}
                        </h2>

                        <p
                            id="confirm-dialog-message"
                            className="mt-2 break-words text-sm leading-relaxed text-zinc-500 dark:text-zinc-400"
                        >
                            {message}
                        </p>
                    </div>
                </div>

                <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="min-h-11 w-full rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 sm:w-auto"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                />
                                Deleting...
                            </>
                        ) : (
                            "Delete"
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ConfirmDialog;
