import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Trash2, Send, Heart, LoaderCircle } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../api";

const EMOJIS = ["👏", "🚀", "⭐", "❤️", "🔥"];

export default function AppreciationBoard() {
    const { currentWorkspace, user } = useSelector(
        (state) => state.workspace
    );

    const [messages, setMessages] = useState([]);
    const [to, setTo] = useState("");
    const [emoji, setEmoji] = useState("👏");
    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const workspaceId = currentWorkspace?.id;
    const currentUserId = user?.id;

    // Get actual members of the selected workspace.
    const teamMembers = useMemo(() => {
        if (!currentWorkspace) return [];

        const owner = currentWorkspace.owner;

        const members = (currentWorkspace.members || [])
            .map((member) => member.user || member)
            .filter((member) => member?.id);

        const allMembers = [
            ...(owner?.id ? [owner] : []),
            ...members,
        ];

        // Remove duplicate users.
        return allMembers.filter(
            (member, index, array) =>
                array.findIndex((item) => item.id === member.id) === index
        );
    }, [currentWorkspace]);

    const availableMembers = teamMembers.filter(
        (member) => member.id !== currentUserId
    );

    // Load appreciation messages from Spring Boot.
    useEffect(() => {
        let active = true;

        const loadAppreciations = async () => {
            if (!workspaceId) {
                setMessages([]);
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const data = await api(
                    `/workspaces/${encodeURIComponent(workspaceId)}/appreciations`
                );

                if (active) {
                    setMessages(Array.isArray(data) ? data : []);
                }
            } catch (error) {
                if (active) {
                    toast.error(error.message || "Failed to load appreciations");
                    setMessages([]);
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadAppreciations();

        return () => {
            active = false;
        };
    }, [workspaceId]);

    // Send appreciation.
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!workspaceId || !to || !message.trim()) {
            toast.error("Please complete all fields");
            return;
        }

        if (to === currentUserId) {
            toast.error("You cannot appreciate yourself");
            return;
        }

        setSubmitting(true);

        try {
            const created = await api(
                `/workspaces/${encodeURIComponent(workspaceId)}/appreciations`,
                {
                    method: "POST",
                    body: {
                        toUserId: to,
                        emoji,
                        message: message.trim(),
                    },
                }
            );

            setMessages((prev) => [created, ...prev]);

            setTo("");
            setEmoji("👏");
            setMessage("");

            toast.success("Appreciation sent successfully!");
        } catch (error) {
            toast.error(error.message || "Failed to send appreciation");
        } finally {
            setSubmitting(false);
        }
    };

    // Delete your own appreciation.
    const handleDelete = async (id) => {
        if (!window.confirm("Delete this appreciation message?")) return;

        setDeletingId(id);

        try {
            await api(`/appreciations/${encodeURIComponent(id)}`, {
                method: "DELETE",
            });

            setMessages((prev) =>
                prev.filter((item) => item.id !== id)
            );

            toast.success("Appreciation deleted");
        } catch (error) {
            toast.error(error.message || "Failed to delete appreciation");
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
        });
    };

    if (!workspaceId) {
        return (
            <div className="ab-empty">
                Please select a workspace to view appreciations.
            </div>
        );
    }

    return (
        <div className="ab-container">
            <style>{`
                .ab-container {
                    width: 100%;
                    color: var(--text-primary, inherit);
                }

                .ab-form {
                    display: grid;
                    gap: 15px;
                    padding: 20px;
                    border: 1px solid var(--border-color, #ddd);
                    border-radius: 14px;
                    background: var(--card-bg, transparent);
                    margin-bottom: 25px;
                }

                .ab-field {
                    display: grid;
                    gap: 7px;
                }

                .ab-field label {
                    font-size: 13px;
                    font-weight: 600;
                }

                .ab-input,
                .ab-select {
                    width: 100%;
                    box-sizing: border-box;
                    padding: 11px 12px;
                    border: 1px solid var(--border-color, #ddd);
                    border-radius: 9px;
                    background: var(--card-bg, transparent);
                    color: inherit;
                    outline: none;
                    font: inherit;
                }

                .ab-input:focus,
                .ab-select:focus {
                    border-color: #8b5cf6;
                }

                .ab-emoji-row {
                    display: flex;
                    gap: 9px;
                    flex-wrap: wrap;
                }

                .ab-emoji {
                    width: 42px;
                    height: 42px;
                    border: 1px solid var(--border-color, #ddd);
                    border-radius: 10px;
                    background: transparent;
                    cursor: pointer;
                    font-size: 20px;
                }

                .ab-emoji.active {
                    border-color: #8b5cf6;
                    background: rgba(139, 92, 246, 0.15);
                }

                .ab-submit {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 11px 18px;
                    border: 0;
                    border-radius: 9px;
                    background: #7c3aed;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .ab-submit:hover {
                    background: #6d28d9;
                    transform: translateY(-1px);
                }

                .ab-submit:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                    transform: none;
                }

                .ab-list {
                    display: grid;
                    gap: 12px;
                }

                .ab-message {
                    padding: 16px;
                    border: 1px solid var(--border-color, #ddd);
                    border-radius: 12px;
                    background: var(--card-bg, transparent);
                }

                .ab-message-top {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-bottom: 10px;
                }

                .ab-message-emoji {
                    font-size: 25px;
                }

                .ab-message-text {
                    margin: 0;
                    font-size: 14px;
                    line-height: 1.6;
                    overflow-wrap: anywhere;
                }

                .ab-message-date {
                    display: block;
                    margin-top: 9px;
                    font-size: 11px;
                    color: var(--text-secondary, #888);
                }

                .ab-message-actions {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 10px;
                }

                .ab-delete {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    border: 0;
                    background: transparent;
                    color: #ef4444;
                    cursor: pointer;
                    font-size: 12px;
                }

                .ab-delete:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .ab-empty {
                    padding: 25px;
                    text-align: center;
                    border: 1px dashed var(--border-color, #ddd);
                    border-radius: 12px;
                    color: var(--text-secondary, #888);
                }

                .ab-loading {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 9px;
                    padding: 30px;
                    color: var(--text-secondary, #888);
                }

                .ab-spinner {
                    animation: ab-spin 1s linear infinite;
                }

                @keyframes ab-spin {
                    to { transform: rotate(360deg); }
                }

                @media (max-width: 600px) {
                    .ab-form {
                        padding: 14px;
                    }

                    .ab-message {
                        padding: 13px;
                    }
                }
            `}</style>

            {/* Appreciation Form */}
            <form className="ab-form" onSubmit={handleSubmit}>
                <div className="ab-field">
                    <label htmlFor="ab-member">
                        Appreciate a teammate
                    </label>

                    <select
                        id="ab-member"
                        className="ab-select"
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        required
                    >
                        <option value="">Select team member</option>

                        {availableMembers.map((member) => (
                            <option key={member.id} value={member.id}>
                                {member.name}
                            </option>
                        ))}
                    </select>

                    {availableMembers.length === 0 && (
                        <small>
                            No other members are available in this workspace.
                        </small>
                    )}
                </div>

                <div className="ab-field">
                    <label>Choose a reaction</label>

                    <div className="ab-emoji-row">
                        {EMOJIS.map((item) => (
                            <button
                                key={item}
                                type="button"
                                className={`ab-emoji ${
                                    emoji === item ? "active" : ""
                                }`}
                                onClick={() => setEmoji(item)}
                                aria-label={`Select ${item}`}
                                aria-pressed={emoji === item}
                            >
                                {item}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="ab-field">
                    <label htmlFor="ab-message">
                        Your appreciation message
                    </label>

                    <textarea
                        id="ab-message"
                        className="ab-input"
                        rows="3"
                        maxLength={300}
                        placeholder="Write something nice..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        required
                    />

                    <small>{message.length}/300 characters</small>
                </div>

                <button
                    type="submit"
                    className="ab-submit"
                    disabled={
                        submitting ||
                        !to ||
                        !message.trim() ||
                        availableMembers.length === 0
                    }
                >
                    {submitting ? (
                        <>
                            <LoaderCircle size={17} className="ab-spinner" />
                            Sending...
                        </>
                    ) : (
                        <>
                            <Send size={16} />
                            Send Appreciation
                        </>
                    )}
                </button>
            </form>

            {/* Appreciation Messages */}
            <div className="ab-list">
                {loading ? (
                    <div className="ab-loading">
                        <LoaderCircle size={20} className="ab-spinner" />
                        Loading appreciations...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="ab-empty">
                        <Heart
                            size={28}
                            style={{ marginBottom: 10, color: "#8b5cf6" }}
                        />
                        <p>No appreciation messages yet.</p>
                        Be the first to appreciate a teammate!
                    </div>
                ) : (
                    messages.map((item) => (
                        <article key={item.id} className="ab-message">
                            <div className="ab-message-top">
                                <span className="ab-message-emoji">
                                    {item.emoji}
                                </span>

                                <div>
                                    <strong>{item.from}</strong>
                                    <span> appreciated </span>
                                    <strong>{item.to}</strong>
                                </div>
                            </div>

                            <p className="ab-message-text">
                                {item.message}
                            </p>

                            <span className="ab-message-date">
                                {formatDate(item.createdAt)}
                            </span>

                            {item.fromUserId === currentUserId && (
                                <div className="ab-message-actions">
                                    <button
                                        type="button"
                                        className="ab-delete"
                                        disabled={deletingId === item.id}
                                        onClick={() => handleDelete(item.id)}
                                    >
                                        {deletingId === item.id ? (
                                            <LoaderCircle
                                                size={14}
                                                className="ab-spinner"
                                            />
                                        ) : (
                                            <Trash2 size={14} />
                                        )}
                                        Delete
                                    </button>
                                </div>
                            )}
                        </article>
                    ))
                )}
            </div>
        </div>
    );
}