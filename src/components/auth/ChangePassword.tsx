import { useEffect, useState } from "react"
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from "../../integrations/supabase/client"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react"
import { useAuth } from '@/services/useAuth';
import { AuthShell } from "./AuthShell"
import { PasswordField } from "./PasswordField"

export default function ChangePassword() {
    const [oldPassword, setOldPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [error, setError] = useState("")
    const [done, setDone] = useState(false)
    const [loading, setLoading] = useState(false)
    const [isRecovery, setIsRecovery] = useState(false)
    const { user, loading: authLoading, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // Redirect if not authenticated and not in recovery
        if (!authLoading && !isAuthenticated && !isRecovery) {
            navigate('/auth');
        }
    }, [authLoading, isAuthenticated, isRecovery, navigate]);

    useEffect(() => {
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY") {
                setIsRecovery(true)
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")

        if (newPassword.length < 8) {
            setError("Use at least 8 characters for your new password.")
            return
        }

        if (newPassword !== confirmPassword) {
            setError("The new passwords don’t match.")
            return
        }

        setLoading(true)
        try {
            if (!isRecovery) {
                const {
                    data: { user },
                } = await supabase.auth.getUser()

                if (!user?.email) {
                    setError("Your session has expired. Sign in again to continue.")
                    return
                }

                const { error: verifyError } =
                    await supabase.auth.signInWithPassword({
                        email: user.email,
                        password: oldPassword,
                    })

                if (verifyError) {
                    setError("Your current password is incorrect.")
                    return
                }
            }

            const { error } = await supabase.auth.updateUser({
                password: newPassword,
            })

            if (error) {
                setError(error.message)
            } else {
                setDone(true)
                setOldPassword("")
                setNewPassword("")
                setConfirmPassword("")

                if (isRecovery) {
                    await supabase.auth.signOut()
                }
            }
        } catch (err: any) {
            setError(err.message ?? "Couldn’t update your password. Try again.")
        } finally {
            setLoading(false)
        }
    }

    if (authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!user && !isRecovery) {
        return null;
    }

    const backLink = (
        <Link
            to={isRecovery ? "/auth" : "/"}
            className="mb-8 inline-flex items-center gap-2 rounded text-sm text-muted-foreground hover:text-foreground"
        >
            <ArrowLeft className="h-4 w-4" />
            {isRecovery ? "Back to sign in" : "Back to vault"}
        </Link>
    )

    return (
        <AuthShell aside={backLink}>
            <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">
                {isRecovery ? "Set a new account password" : "Change account password"}
            </h1>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                This is the password you sign in with. Your vault password and encrypted items aren’t affected.
            </p>

            {done ? (
                <div className="mt-8 flex gap-3 rounded-lg border bg-card p-4">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-vault-note" />
                    <div>
                        <p className="font-medium">Password updated</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {isRecovery ? "Sign in with your new password." : "Use it the next time you sign in."}
                        </p>
                    </div>
                </div>
            ) : (
                <form onSubmit={handleChangePassword} className="mt-8 space-y-5">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isRecovery && (
                        <div className="space-y-2">
                            <Label htmlFor="current-password">Current password</Label>
                            <PasswordField
                                id="current-password"
                                autoComplete="current-password"
                                value={oldPassword}
                                onChange={(e) => setOldPassword(e.target.value)}
                                required
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="new-password">New password</Label>
                        <PasswordField
                            id="new-password"
                            autoComplete="new-password"
                            placeholder="At least 8 characters"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm new password</Label>
                        <PasswordField
                            id="confirm-password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    <Button type="submit" className="h-11 w-full" disabled={loading}>
                        {loading && <Loader2 className="animate-spin" />}
                        Update password
                    </Button>
                </form>
            )}
        </AuthShell>
    )
}
