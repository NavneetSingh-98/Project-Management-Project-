
import { useState } from "react";
import { Mail, UserPlus } from "lucide-react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { api } from "../api";

const InviteMemberDialog = ({ isDialogOpen, setIsDialogOpen }) => {
    const currentWorkspace = useSelector(
        (state) => state.workspace?.currentWorkspace || null
    );

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        email: "",
        role: "MEMBER",
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!currentWorkspace?.id) {
            toast.error("Please select a workspace first");
            return;
        }

        const email = formData.email.trim().toLowerCase();

        if (!email) {
            toast.error("Please enter an email address");
            return;
        }

        setIsSubmitting(true);

        try {
            await api(
                `/workspaces/${currentWorkspace.id}/invites`,
                {
                    method: "POST",
                    body: {
                        email,
                        role: formData.role,
                    },
                }
            );

            toast.success("Invitation sent successfully!");

            setFormData({
                email: "",
                role: "MEMBER",
            });

            setIsDialogOpen(false);

        } catch (error) {
            toast.error(
                error?.message || "Failed to send invitation"
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        if (isSubmitting) return;
        setIsDialogOpen(false);
    };

    if (!isDialogOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur flex items-center justify-center z-50 p-4">

            <div className="bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl p-6 w-full max-w-md text-zinc-900 dark:text-zinc-200">

                {/* Header */}
                <div className="mb-4">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <UserPlus className="size-5 text-blue-500" />
                        Invite Team Member
                    </h2>

                    {currentWorkspace && (
                        <p className="text-sm text-zinc-700 dark:text-zinc-400 mt-1">
                            Inviting to workspace:{" "}
                            <span className="text-blue-600 dark:text-blue-400">
                                {currentWorkspace.name}
                            </span>
                        </p>
                    )}
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">

                    {/* Email */}
                    <div className="space-y-2">
                        <label
                            htmlFor="invite-email"
                            className="text-sm font-medium"
                        >
                            Email Address
                        </label>

                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4" />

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
                                className="pl-10 mt-1 w-full rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 text-sm py-2 px-3 focus:outline-none focus:border-blue-500"
                                required
                                disabled={isSubmitting}
                            />
                        </div>
                    </div>

                    {/* Role */}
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
                            className="w-full rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 py-2 px-3 text-sm focus:outline-none focus:border-blue-500"
                            disabled={isSubmitting}
                        >
                            <option value="MEMBER">Member</option>
                            <option value="ADMIN">Admin</option>
                        </select>
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-3 pt-2">

                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="px-5 py-2 rounded text-sm border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting || !currentWorkspace?.id}
                            className="px-5 py-2 rounded text-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white disabled:opacity-50 hover:opacity-90 transition"
                        >
                            {isSubmitting
                                ? "Sending..."
                                : "Send Invitation"}
                        </button>

                    </div>
                </form>
            </div>
        </div>
    );
};

export default InviteMemberDialog;

