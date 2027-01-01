import { useState } from "react";

const EMOJIS = ["👏", "🚀", "⭐", "❤️"];

export default function TaskReaction({ taskId }) {
    const [counts, setCounts] = useState({
        "👏": 0,
        "🚀": 0,
        "⭐": 0,
        "❤️": 0,
    });

    const [selected, setSelected] = useState(null);

    const handleReaction = (emoji) => {
        setCounts((prev) => {
            const updated = { ...prev };

            if (selected) {
                updated[selected] = Math.max(
                    0,
                    updated[selected] - 1
                );
            }

            if (selected !== emoji) {
                updated[emoji] += 1;
            }

            return updated;
        });

        setSelected((prev) => prev === emoji ? null : emoji);
    };

    return (
        <div className="tr-container" data-task-id={taskId}>
            <style>{`
                .tr-container {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 7px;
                    margin-top: 12px;
                }

                .tr-label {
                    width: 100%;
                    font-size: 11px;
                    font-weight: 600;
                    color: var(--text-secondary, #888);
                }

                .tr-button {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    padding: 5px 10px;
                    border: 1px solid var(--border-color, #ddd);
                    border-radius: 20px;
                    background: var(--card-bg, transparent);
                    color: inherit;
                    cursor: pointer;
                    transition: 0.2s ease;
                }

                .tr-button:hover {
                    transform: translateY(-2px);
                    border-color: #8b5cf6;
                    background: rgba(139, 92, 246, 0.1);
                }

                .tr-button.active {
                    border-color: #8b5cf6;
                    background: rgba(139, 92, 246, 0.16);
                }

                .tr-count {
                    font-size: 11px;
                    font-weight: 600;
                }
            `}</style>

            <span className="tr-label">
                Appreciate this task
            </span>

            {EMOJIS.map((emoji) => (
                <button
                    key={emoji}
                    type="button"
                    className={`tr-button ${selected === emoji ? "active" : ""}`}
                    onClick={() => handleReaction(emoji)}
                    aria-label={`React with ${emoji}`}
                    aria-pressed={selected === emoji}
                >
                    {emoji}
                    <span className="tr-count">
                        {counts[emoji]}
                    </span>
                </button>
            ))}
        </div>
    );
}