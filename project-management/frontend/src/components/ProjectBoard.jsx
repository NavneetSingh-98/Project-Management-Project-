import { useState } from "react";
import { useDispatch } from "react-redux";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { api, runAction } from "../api";

const columns = [
    { id: "TODO", title: "To Do" },
    { id: "IN_PROGRESS", title: "In Progress" },
    { id: "DONE", title: "Done" },
];

export default function ProjectBoard({ tasks }) {
    const dispatch = useDispatch();
    // cards that are still saving: { taskId: newStatus }
    const [moving, setMoving] = useState({});

    const getStatus = (task) => moving[task.id] || task.status;

    const handleDragEnd = async ({ source, destination, draggableId }) => {
        if (!destination || destination.droppableId === source.droppableId) return;

        const task = tasks.find((t) => String(t.id) === draggableId);
        if (!task) return;

        // show the card in the new column immediately
        setMoving((prev) => ({ ...prev, [task.id]: destination.droppableId }));

        try {
            await runAction(
                dispatch,
                () => api(`/tasks/${task.id}`, { method: "PATCH", body: { status: destination.droppableId } }),
                "Task status updated"
            );
        } finally {
            // use the saved status again (the card goes back if saving failed)
            setMoving((prev) => {
                const next = { ...prev };
                delete next[task.id];
                return next;
            });
        }
    };

    return (
        <DragDropContext onDragEnd={handleDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {columns.map((column) => {
                    const columnTasks = tasks.filter((t) => getStatus(t) === column.id);

                    return (
                        <div key={column.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3">
                            <h3 className="text-sm font-semibold mb-3">
                                {column.title} ({columnTasks.length})
                            </h3>

                            <Droppable droppableId={column.id}>
                                {(provided, snapshot) => (
                                    <div
                                        ref={provided.innerRef}
                                        {...provided.droppableProps}
                                        className={`min-h-40 rounded p-1 ${snapshot.isDraggingOver ? "bg-blue-50 dark:bg-blue-950/40" : ""}`}
                                    >
                                        {columnTasks.map((task, index) => (
                                            <Draggable key={task.id} draggableId={String(task.id)} index={index} isDragDisabled={Boolean(moving[task.id])}>
                                                {(provided) => (
                                                    <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        {...provided.dragHandleProps}
                                                        className={`mb-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-3 ${moving[task.id] ? "opacity-60" : ""}`}
                                                    >
                                                        <p className="text-sm font-medium">{task.title}</p>
                                                        <div className="mt-2 flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                                                            <span>{task.priority}</span>
                                                            <span>{task.assignee?.name || "Unassigned"}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}
                                    </div>
                                )}
                            </Droppable>
                        </div>
                    );
                })}
            </div>
        </DragDropContext>
    );
}