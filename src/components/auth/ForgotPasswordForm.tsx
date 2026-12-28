import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ArrowLeft, MailCheck } from "lucide-react"
import { useAuth } from '@/services/useAuth';

interface ForgotPasswordFormProps {
    onBack: () => void;
}

export default function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
    const [email, setEmail] = useState("")
    const [error, setError] = useState("")
    const [sentTo, setSentTo] = useState("")
    const [loading, setLoading] = useState(false)
    const { resetPassword } = useAuth();

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError("")

        try {
            await resetPassword(email);
            setSentTo(email)
        } catch (err: any) {
            setError(err.message ?? "Couldn’t send the reset link. Try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div>
            <button
                type="button"
                onClick={onBack}
                className="mb-8 inline-flex items-center gap-2 rounded text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
            </button>

            <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">Reset your account password</h1>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                We’ll email you a link to set a new account password. This doesn’t change your vault password, which only you know and can’t be reset.
            </p>

            {sentTo ? (
                <div className="mt-8 flex gap-3 rounded-lg border bg-card p-4">
                    <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-vault-note" />
                    <div>
                        <p className="font-medium">Check your inbox</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            If an account exists for {sentTo}, a reset link is on its way.
                        </p>
                    </div>
                </div>
            ) : (
                <form onSubmit={handleResetPassword} className="mt-8 space-y-5">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="h-11"
                            required
                        />
                    </div>

                    <Button type="submit" className="h-11 w-full" disabled={loading}>
                        {loading && <Loader2 className="animate-spin" />}
                        Send reset link
                    </Button>
                </form>
            )}
        </div>
    )
}
