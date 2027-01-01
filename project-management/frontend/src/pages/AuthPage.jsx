
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../api";

const titles = {
    login: "Sign in",
    register: "Create account",
    forgot: "Forgot password",
    reset: "Set a new password",
};

const inputClass =
    "w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 text-sm";

const linkClass = "text-blue-600 dark:text-blue-400 hover:underline";

const AuthPage = ({ resetToken, onResetDone, onSignedIn }) => {
    const [mode, setMode] = useState(resetToken ? "reset" : "login");
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [busy, setBusy] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const change = ({ target: { name, value } }) => {
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const switchMode = (next) => {
        setMode(next);
        setShowPassword(false);
    };

    const submit = async (e) => {
        e.preventDefault();
        if (busy) return;

        setBusy(true);

        try {
            if (mode === "login" || mode === "register") {
                const result = await api(`/auth/${mode}`, {
                    method: "POST",
                    body: form,
                });

                onSignedIn(result);
                return;
            }

            const isForgot = mode === "forgot";

            const result = await api(
                isForgot ? "/auth/forgot-password" : "/auth/reset-password",
                {
                    method: "POST",
                    body: isForgot
                        ? { email: form.email }
                        : { token: resetToken, password: form.password },
                }
            );

            toast.success(result.message);

            if (isForgot) {
                switchMode("login");
            } else {
                onResetDone();
                switchMode("login");
            }
        } catch (error) {
            toast.error(error.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
            <div className="w-full max-w-sm border border-zinc-300 dark:border-zinc-800 rounded-xl p-6">
                <form onSubmit={submit} className="space-y-4">
                    <h1 className="text-xl font-semibold">{titles[mode]}</h1>

                    {mode === "register" && (
                        <input
                            className={inputClass}
                            name="name"
                            placeholder="Full name"
                            value={form.name}
                            onChange={change}
                            maxLength={80}
                            required
                        />
                    )}

                    {mode !== "reset" && (
                        <input
                            className={inputClass}
                            type="email"
                            name="email"
                            placeholder="Email"
                            value={form.email}
                            onChange={change}
                            required
                        />
                    )}

                    {mode !== "forgot" && (
                        <div className="relative">
                            <input
                                className={`${inputClass} pr-10`}
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Password"
                                value={form.password}
                                onChange={change}
                                minLength={mode === "login" ? undefined : 8}
                                maxLength={72}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute inset-y-0 right-0 px-3 flex items-center text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    )}

                    <button
                        disabled={busy}
                        className="w-full py-2 rounded text-sm bg-blue-600 text-white disabled:opacity-50"
                    >
                        {busy ? (
                            <span
                                role="status"
                                aria-label="Loading"
                                className="inline-block size-5 align-middle rounded-full border-2 border-white/30 border-t-white animate-spin"
                            />
                        ) : (
                            titles[mode]
                        )}
                    </button>
   {/* Login Button */}
                    <div className="flex justify-between text-sm">
                        {mode === "login" ? (
                            <>
                                <button type="button" className={linkClass} onClick={() => switchMode("register")}>
                                    Create account
                                </button>
                                <button type="button" className={linkClass} onClick={() => switchMode("forgot")}>
                                    Forgot password?
                                </button>
                            </>
                        ) : (
                            <button type="button" className={linkClass} onClick={() => switchMode("login")}>
                                Back to sign in
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AuthPage;
