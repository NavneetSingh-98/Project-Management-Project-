
import { useState } from "react";
import MilestoneCelebration from "../components/MilestoneCelebration";

const CelebrationTest = () => {
    const [showCelebration, setShowCelebration] = useState(false);

    return (
        <div className="p-8">
            <button
                onClick={() => setShowCelebration(true)}
                className="px-5 py-3 rounded-lg bg-violet-600 text-white"
            >
                Test Milestone Celebration 🎉
            </button>

            <MilestoneCelebration
                open={showCelebration}
                milestoneTitle="Complete Backend Development"
                onClose={() => setShowCelebration(false)}
            />
        </div>
    );
};

export default CelebrationTest;
