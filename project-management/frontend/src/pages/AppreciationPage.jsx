
import { Heart, Users, Sparkles } from "lucide-react";
import AppreciationBoard from "../components/AppreciationBoard";

export default function AppreciationPage() {
    return (
        <div className="ap-page">
            <style>{`
                .ap-page {
                    width: 100%;
                    max-width: 1100px;
                    margin: 0 auto;
                    padding: 24px;
                    box-sizing: border-box;
                    color: var(--text-primary, inherit);
                    animation: ap-enter 0.3s ease;
                }

                @keyframes ap-enter {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .ap-header {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 25px;
                }

                .ap-icon {
                    display: grid;
                    place-items: center;
                    width: 52px;
                    height: 52px;
                    flex-shrink: 0;
                    border-radius: 14px;
                    background: rgba(139, 92, 246, 0.13);
                    color: #8b5cf6;
                }

                .ap-header h1 {
                    margin: 0;
                    font-size: 25px;
                    font-weight: 700;
                }

                .ap-header p {
                    margin: 5px 0 0;
                    font-size: 13px;
                    color: var(--text-secondary, #888);
                }

                .ap-banner {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 17px;
                    margin-bottom: 25px;
                    border: 1px solid rgba(139, 92, 246, 0.2);
                    border-radius: 13px;
                    background: rgba(139, 92, 246, 0.07);
                }

                .ap-banner p {
                    margin: 0;
                    font-size: 13px;
                    line-height: 1.6;
                }

                .ap-section-title {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 15px;
                    font-size: 17px;
                    font-weight: 650;
                }

                @media (max-width: 600px) {
                    .ap-page {
                        padding: 15px;
                    }

                    .ap-header h1 {
                        font-size: 21px;
                    }

                    .ap-banner {
                        align-items: flex-start;
                    }
                }
            `}</style>

            <header className="ap-header">
                <div className="ap-icon">
                    <Heart size={25} />
                </div>

                <div>
                    <h1>Team Appreciation</h1>
                    <p>Celebrate teamwork and appreciate your teammates.</p>
                </div>
            </header>

            <div className="ap-banner">
                <Sparkles size={23} color="#8b5cf6" />

                <p>
                    A little appreciation goes a long way.
                    Recognise great work and make your team feel valued!
                </p>
            </div>

            <h2 className="ap-section-title">
                <Users size={19} />
                Appreciation Board
            </h2>

            <AppreciationBoard />
        </div>
    );
}
