import { useEffect, useState } from "react";
import "./MilestoneCelebration.css";

const TaskCelebration = () => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener("task-completed", show);
        return () => window.removeEventListener("task-completed", show);
    }, []);

    // Close by itself after 4 seconds
    useEffect(() => {
        if (!open) return;
        const timer = setTimeout(() => setOpen(false), 4000);
        return () => clearTimeout(timer);
    }, [open]);

    if (!open) return null;

    return (
        <div className="celebration-overlay" onClick={() => setOpen(false)}>
            <div className="celebration-confetti">
                {Array.from({ length: 35 }).map((_, index) => (
                    <span
                        key={index}
                        className="confetti-piece"
                        style={{
                            left: `${(index * 37) % 100}%`,
                            animationDelay: `${(index % 10) * 0.15}s`,
                            animationDuration: `${2 + (index % 5) * 0.4}s`
                        }}
                    />
                ))}
            </div>

            <div className="celebration-card" role="status">
                <div className="celebration-icon">✅</div>
                <div className="celebration-tag">TASK COMPLETED</div>
                <h2>Nice Work!</h2>
                <p className="celebration-description">
                    One more task done. Keep it going!
                </p>
                <p className="celebration-footer">Click anywhere to close</p>
            </div>
        </div>
    );
};

export default TaskCelebration;