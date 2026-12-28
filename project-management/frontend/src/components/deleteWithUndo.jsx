import toast from "react-hot-toast";
import { api, runAction } from "../api";

// Deletes tasks and offers an Undo button for 8 seconds
export async function deleteWithUndo(dispatch, ids) {
    let batch;
    const ok = await runAction(dispatch, async () => {
        batch = await api("/tasks/trash", { method: "POST", body: { ids } });
    });
    if (!ok) return false;

    toast(
        (t) => (
            <span className="flex items-center gap-3 text-sm">
                {ids.length === 1 ? "Task deleted" : `${ids.length} tasks deleted`}
                <button
                    type="button"
                    className="font-semibold text-blue-600"
                    onClick={async () => {
                        toast.dismiss(t.id);
                        await runAction(
                            dispatch,
                            () => api(`/tasks/trash/${batch.batchId}/restore`, { method: "POST" }),
                            "Restored"
                        );
                    }}
                >
                    Undo
                </button>
            </span>
        ),
        { duration: 8000 }
    );
    return true;
}