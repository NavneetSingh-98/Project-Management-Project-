
import "./MilestoneCelebration.css";

const MilestoneCelebration = ({
    open,
    milestoneTitle,
    onClose
}) => {

    if (!open) return null;

    return (
        <div className="celebration-overlay">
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

            <div className="celebration-card">
                <div className="celebration-icon">
                    🎉
                </div>

                <div className="celebration-tag">
                    MILESTONE COMPLETED
                </div>

                <h2>Fantastic Work!</h2>

                <p className="celebration-description">
                    You've successfully completed another milestone.
                    Keep up the amazing progress!
                </p>

                <div className="completed-milestone">
                    <span>✓</span>
                    <div>
                        <small>COMPLETED MILESTONE</small>
                        <h3>{milestoneTitle || "Your Milestone"}</h3>
                    </div>
                </div>

                <button
                    className="celebration-button"
                    onClick={onClose}
                >
                    Continue Working →
                </button>

                <p className="celebration-footer">
                    Every milestone brings you closer to your goal.
                </p>
            </div>
        </div>
    );
};

export default MilestoneCelebration;
