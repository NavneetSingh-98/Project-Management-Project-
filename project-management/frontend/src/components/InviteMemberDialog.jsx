
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Mail, UserPlus } from "lucide-react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { api } from "../api";

const InviteMemberDialog = ({
    isDialogOpen,
    setIsDialogOpen,
}) => {
    const currentWorkspace = useSelector(
        (state) => state.workspace?.currentWorkspace || null
    );

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        role: "MEMBER",
    });

    useEffect(() => {
        if (!isDialogOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isDialogOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting || !currentWorkspace) return;

        setIsSubmitting(true);

        try {
            await api(`/workspaces/${currentWorkspace.id}/invites`, {
                method: "POST",
                body: formData,
            });

            toast.success("Invitation sent");
            setFormData({ email: "", role: "MEMBER" });
            setIsDialogOpen(false);
        } catch (error) {
            toast.error(error.message || "Invitation failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isDialogOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="invite-member-title"
                className="my-auto w-full max-w-md rounded-xl border border-zinc-300 bg-white p-6 text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
            >
                <div className="mb-4">
                    <h2
                        id="invite-member-title"
                        className="flex items-center gap-2 text-xl font-bold"
                    >
                        <UserPlus className="size-5" />
                        Invite Team Member
                    </h2>

                    {currentWorkspace && (
                        <p className="text-sm text-zinc-700 dark:text-zinc-400">
                            Inviting to workspace:{" "}
                            <span className="text-blue-600 dark:text-blue-400">
                                {currentWorkspace.name}
                            </span>
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label
                            htmlFor="invite-email"
                            className="text-sm font-medium"
                        >
                            Email Address
                        </label>

                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 w-4 h-4" />

                            <input
                                id="invite-email"
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        email: e.target.value,
                                    }))
                                }
                                placeholder="Enter email address"
                                className="mt-1 w-full rounded border border-zinc-300 bg-white py-2 pl-10 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:placeholder-zinc-500"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="invite-role"
                            className="text-sm font-medium"
                        >
                            Role
                        </label>

                        <select
                            id="invite-role"
                            value={formData.role}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    role: e.target.value,
                                }))
                            }
                            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                        >
                            <option value="MEMBER">Member</option>
                            <option value="ADMIN">Admin</option>
                        </select>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setIsDialogOpen(false)}
                            className="rounded border border-zinc-300 px-5 py-2 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting || !currentWorkspace}
                            className="rounded bg-gradient-to-br from-blue-500 to-blue-600 px-5 py-2 text-sm text-white transition hover:opacity-90 disabled:opacity-50"
                        >
                            {isSubmitting ? "Sending..." : "Send Invitation"}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default InviteMemberDialog;
