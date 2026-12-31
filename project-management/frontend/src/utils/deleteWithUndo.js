
import toast from "react-hot-toast";
import { api, runAction } from "../api";

export async function deleteWithUndo(dispatch, ids) {
    let batch;

    try {
        const ok = await runAction(dispatch, async () => {
            batch = await api("/tasks/trash", {
                method: "POST",
                body: { ids },
            });
        });

        if (!ok) return false;

        toast(
            (t) => (
                <div className="flex items-center gap-3 text-sm">
                    <span>
                        {ids.length === 1
                            ? "Task deleted"
                            : `${ids.length} tasks deleted`}
                    </span>

                    <button
                        type="button"
                        className="font-semibold text-blue-600"
                        onClick={async () => {
                            toast.dismiss(t.id);

                            await runAction(
                                dispatch,
                                () =>
                                    api(
                                        `/tasks/trash/${batch.batchId}/restore`,
                                        { method: "POST" }
                                    ),
                                "Restored"
                            );
                        }}
                    >
                        Undo
                    </button>
                </div>
            ),
            { duration: 8000 }
        );

        return true;
    } catch (error) {
        toast.error(error.message || "Failed to delete task");
        return false;
    }
}
