
import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    StickyNote,
    Search,
    Pin,
    Trash2,
    Pencil,
    X,
    Check,
    Palette,
    Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../api";

const COLORS = [
    { name: "Yellow", value: "yellow" },
    { name: "Blue", value: "blue" },
    { name: "Green", value: "green" },
    { name: "Pink", value: "pink" },
];

const COLOR_STYLES = {
    yellow:
        "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20",
    blue:
        "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20",
    green:
        "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20",
    pink:
        "bg-pink-50 dark:bg-pink-500/10 border-pink-200 dark:border-pink-500/20",
};

function QuickNotes({ userId }) {
    const [notes, setNotes] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [pinningId, setPinningId] = useState(null);

    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [color, setColor] = useState("yellow");

    // Fetch notes from Spring Boot
    useEffect(() => {
        let active = true;

        const fetchNotes = async () => {
            if (!userId) {
                setNotes([]);
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const data = await api("/quick-notes");

                if (active) {
                    setNotes(Array.isArray(data) ? data : []);
                }
            } catch (error) {
                if (active) {
                    toast.error(error.message || "Failed to load notes");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchNotes();

        return () => {
            active = false;
        };
    }, [userId]);

    // Search and pinned-note sorting
    const filteredNotes = useMemo(() => {
        return [...notes]
            .filter((note) =>
                `${note.title || ""} ${note.content || ""}`
                    .toLowerCase()
                    .includes(search.toLowerCase())
            )
            .sort(
                (a, b) => Number(b.pinned) - Number(a.pinned)
            );
    }, [notes, search]);

    // Reset editor
    const resetEditor = () => {
        setTitle("");
        setContent("");
        setColor("yellow");
        setEditingId(null);
        setIsEditorOpen(false);
    };

    // Open new note
    const openNewNote = () => {
        setTitle("");
        setContent("");
        setColor("yellow");
        setEditingId(null);
        setIsEditorOpen(true);
    };

    // Open existing note for editing
    const openEditNote = (note) => {
        setTitle(note.title || "");
        setContent(note.content || "");
        setColor(note.color || "yellow");
        setEditingId(note.id);
        setIsEditorOpen(true);
    };

    // Create or update note in MongoDB
    const saveNote = async () => {
        if (!title.trim() && !content.trim()) {
            toast.error("Please enter a title or note content");
            return;
        }

        const body = {
            title: title.trim(),
            content: content.trim(),
            color,
        };

        setIsSaving(true);

        try {
            if (editingId) {
                const updatedNote = await api(
                    `/quick-notes/${encodeURIComponent(editingId)}`,
                    {
                        method: "PUT",
                        body,
                    }
                );

                setNotes((prev) =>
                    prev.map((note) =>
                        note.id === editingId ? updatedNote : note
                    )
                );

                toast.success("Note updated successfully");
            } else {
                const newNote = await api("/quick-notes", {
                    method: "POST",
                    body,
                });

                setNotes((prev) => [newNote, ...prev]);

                toast.success("Note saved successfully");
            }

            resetEditor();
        } catch (error) {
            toast.error(error.message || "Failed to save note");
        } finally {
            setIsSaving(false);
        }
    };

    // Delete note from MongoDB
    const deleteNote = async (id) => {
        setDeletingId(id);

        try {
            await api(`/quick-notes/${encodeURIComponent(id)}`, {
                method: "DELETE",
            });

            setNotes((prev) =>
                prev.filter((note) => note.id !== id)
            );

            toast.success("Note deleted successfully");
        } catch (error) {
            toast.error(error.message || "Failed to delete note");
        } finally {
            setDeletingId(null);
        }
    };

    // Pin/unpin note in MongoDB
    const togglePin = async (id) => {
        setPinningId(id);

        try {
            const updatedNote = await api(
                `/quick-notes/${encodeURIComponent(id)}/pin`,
                {
                    method: "PATCH",
                }
            );

            setNotes((prev) =>
                prev.map((note) =>
                    note.id === id ? updatedNote : note
                )
            );

            toast.success(
                updatedNote.pinned
                    ? "Note pinned successfully"
                    : "Note unpinned successfully"
            );
        } catch (error) {
            toast.error(error.message || "Failed to update pin");
        } finally {
            setPinningId(null);
        }
    };

    // Format note date
    const formatDate = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "";

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
        });
    };

    return (
        <div className="w-full min-w-0 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-sm">

            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 min-w-0">
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-500/10">
                        <StickyNote
                            size={18}
                            className="text-amber-600 dark:text-amber-400"
                        />
                    </div>

                    <div>
                        <h2 className="font-semibold text-gray-900 dark:text-white text-base">
                            Quick Notes
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-zinc-400">
                            Your personal workspace
                        </p>
                    </div>
                </div>

                <button
                    onClick={openNewNote}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
                >
                    <Plus size={15} />
                    Add Note
                </button>
            </div>

            {/* Search */}
            <div className="relative mb-4">
                <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search your notes..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 placeholder:text-gray-400"
                />
            </div>

            {/* Notes count */}
            <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-gray-500 dark:text-zinc-400">
                    MY NOTES ({notes.length})
                </p>

                {notes.some((note) => note.pinned) && (
                    <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                        <Pin size={12} />
                        Pinned notes
                    </span>
                )}
            </div>

            {/* Notes list */}
            {loading ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2">
                    <Loader2
                        size={23}
                        className="animate-spin text-blue-500"
                    />
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                        Loading your notes...
                    </p>
                </div>
            ) : filteredNotes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 max-h-[440px] overflow-y-auto pr-1">

                    {filteredNotes.map((note) => (
                        <div
                            key={note.id}
                            className={`group relative rounded-lg border p-3.5 transition hover:shadow-sm ${
                                COLOR_STYLES[note.color] ||
                                COLOR_STYLES.yellow
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm font-semibold text-gray-800 dark:text-zinc-100 break-words">
                                    {note.title || "Untitled note"}
                                </h3>

                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        onClick={() => togglePin(note.id)}
                                        disabled={pinningId === note.id}
                                        title={note.pinned ? "Unpin note" : "Pin note"}
                                        className={`p-1.5 rounded-md transition disabled:opacity-50 ${
                                            note.pinned
                                                ? "text-amber-600 bg-amber-100 dark:bg-amber-500/20"
                                                : "text-gray-400 hover:text-amber-600 hover:bg-white/50"
                                        }`}
                                    >
                                        {pinningId === note.id ? (
                                            <Loader2
                                                size={14}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Pin size={14} />
                                        )}
                                    </button>

                                    <button
                                        onClick={() => openEditNote(note)}
                                        title="Edit note"
                                        className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-white/50 transition"
                                    >
                                        <Pencil size={14} />
                                    </button>

                                    <button
                                        onClick={() => deleteNote(note.id)}
                                        disabled={deletingId === note.id}
                                        title="Delete note"
                                        className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-white/50 transition disabled:opacity-50"
                                    >
                                        {deletingId === note.id ? (
                                            <Loader2
                                                size={14}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Trash2 size={14} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <p className="mt-2 text-xs leading-5 text-gray-600 dark:text-zinc-300 whitespace-pre-wrap break-words line-clamp-5">
                                {note.content}
                            </p>

                            <div className="mt-3 pt-2 border-t border-black/5 dark:border-white/10">
                                <p className="text-[10px] text-gray-500 dark:text-zinc-400">
                                    Updated{" "}
                                    {formatDate(
                                        note.updatedAt || note.createdAt
                                    )}
                                </p>
                            </div>
                        </div>
                    ))}

                </div>
            ) : (
                <div className="py-8 text-center">
                    <div className="w-11 h-11 mx-auto rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mb-3">
                        <StickyNote
                            size={20}
                            className="text-gray-400"
                        />
                    </div>

                    <p className="text-sm font-medium text-gray-700 dark:text-zinc-200">
                        {search ? "No notes found" : "No notes yet"}
                    </p>

                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                        {search
                            ? "Try another search keyword."
                            : "Create a note to remember something important."}
                    </p>

                    {!search && (
                        <button
                            onClick={openNewNote}
                            className="mt-3 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                            Create your first note
                        </button>
                    )}
                </div>
            )}

            {/* Note editor */}
            {isEditorOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-2xl">

                        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800">
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                {editingId ? "Edit Note" : "Create Note"}
                            </h3>

                            <button
                                onClick={resetEditor}
                                disabled={isSaving}
                                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-4 space-y-4">
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Note title..."
                                maxLength={80}
                                className="w-full px-3 py-2.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                            />

                            <div>
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Write something important..."
                                    rows={5}
                                    maxLength={2000}
                                    className="w-full resize-none px-3 py-3 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 placeholder:text-gray-400"
                                />

                                <p className="text-right text-[10px] text-gray-400 mt-1">
                                    {content.length}/2000
                                </p>
                            </div>

                            {/* Color selector */}
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <Palette
                                        size={14}
                                        className="text-gray-500"
                                    />
                                    <span className="text-xs font-medium text-gray-600 dark:text-zinc-300">
                                        Note colour
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    {COLORS.map((item) => (
                                        <button
                                            key={item.value}
                                            onClick={() => setColor(item.value)}
                                            disabled={isSaving}
                                            title={item.name}
                                            className={`w-8 h-8 rounded-full border-2 transition ${
                                                COLOR_STYLES[item.value]
                                            } ${
                                                color === item.value
                                                    ? "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-zinc-900"
                                                    : "border-transparent"
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 p-4 border-t border-gray-100 dark:border-zinc-800">
                            <button
                                onClick={resetEditor}
                                disabled={isSaving}
                                className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={saveNote}
                                disabled={
                                    isSaving ||
                                    (!title.trim() && !content.trim())
                                }
                                className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition"
                            >
                                {isSaving ? (
                                    <Loader2
                                        size={15}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Check size={15} />
                                )}

                                {isSaving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Note"
                                        : "Save Note"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default QuickNotes;
