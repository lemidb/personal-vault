import React, { useState } from 'react';
import { Check, Clock, Loader2, TriangleAlert } from 'lucide-react';
import { useVaultContext } from '@/contexts/VaultContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { VaultMark, Wordmark } from '@/components/brand/VaultMark';
import { PasswordField } from '@/components/auth/PasswordField';
import { ThemeToggle } from '@/context/theme-toggle';
import { cn } from '@/lib/utils';

const RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'A lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
];

interface VaultUnlockProps {
  email?: string;
  onSignOut: () => void;
}

export const VaultUnlock = ({ email, onSignOut }: VaultUnlockProps) => {
  const { hasVaultAccount, setupVault, unlockVault, isLoading, lockReason } = useVaultContext();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorDesc, setErrorDesc] = useState<string | null>(null);

  const isSetup = hasVaultAccount === false;
  const rulesMet = RULES.every((r) => r.test(password));
  const matches = confirmPassword.length > 0 && password === confirmPassword;
  const canSubmit = isSetup ? rulesMet && matches : password.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setIsSubmitting(true);
    setErrorDesc(null);

    try {
      if (isSetup) {
        await setupVault(password);
      } else {
        await unlockVault(password);
      }
    } catch (err: any) {
      setErrorDesc(isSetup ? err.message || 'Couldn’t create your vault. Try again.' : 'That vault password is incorrect.');
      setPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  // isLoading is also true while a key is being derived; only show the bare loader before status is known
  if (isLoading && hasVaultAccount === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <VaultMark className="h-12 w-12" spinning />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background px-4 py-6 sm:px-8">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2.5">
          <VaultMark className="h-8 w-8" />
          <Wordmark />
        </span>
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-[380px]">
          <VaultMark className="h-[4.5rem] w-[4.5rem] rounded-[1.1rem] shadow-[0_12px_32px_-12px_rgba(20,32,51,0.55)]" spinning={isSubmitting} />

          <h1 className="mt-8 text-[1.75rem] font-semibold tracking-[-0.02em]">
            {isSetup ? 'Create your vault password' : 'Unlock your vault'}
          </h1>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
            {isSetup
              ? 'This password encrypts every item in your vault. It never leaves this device.'
              : isSubmitting
                ? 'Deriving your key on this device…'
                : 'Your vault password decrypts your items in this browser. It’s never sent to our servers.'}
          </p>

          {!isSetup && lockReason === 'timeout' && !isSubmitting && (
            <div role="status" className="mt-6 flex gap-3 rounded-lg border bg-card p-3.5 text-sm">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
              <p>
                <span className="font-medium">Your vault locked itself.</span>{' '}
                <span className="text-muted-foreground">
                  It locks 5 minutes after you unlock it, and your clipboard was cleared. Enter your vault password to continue.
                </span>
              </p>
            </div>
          )}

          {isSetup && (
            <div className="mt-6 flex gap-3 rounded-lg border border-brass/30 bg-[hsl(var(--brass-soft))] p-3.5 text-sm">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
              <p>
                <span className="font-medium">No one can reset it, including us.</span>{' '}
                <span className="text-muted-foreground">If you forget it, your items can’t be recovered. Store it somewhere safe.</span>
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="vault-password">Vault password</Label>
              <PasswordField
                id="vault-password"
                autoFocus
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorDesc(null);
                }}
                disabled={isSubmitting}
                aria-invalid={!!errorDesc}
                aria-describedby={errorDesc ? 'vault-error' : undefined}
                className={cn(errorDesc && 'border-destructive focus-visible:ring-destructive')}
              />
              {errorDesc && (
                <p id="vault-error" role="alert" className="text-sm text-destructive">
                  {errorDesc}
                </p>
              )}
            </div>

            {isSetup && (
              <>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm" aria-label="Password requirements">
                  {RULES.map((r) => {
                    const ok = r.test(password);
                    return (
                      <li key={r.label} className={cn('flex items-center gap-2 transition-colors', ok ? 'text-foreground' : 'text-muted-foreground')}>
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded-full border',
                            ok ? 'border-vault-note bg-vault-note text-white' : 'border-border'
                          )}
                        >
                          {ok && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        {r.label}
                      </li>
                    );
                  })}
                </ul>

                <div className="space-y-2">
                  <Label htmlFor="vault-password-confirm">Confirm vault password</Label>
                  <PasswordField
                    id="vault-password-confirm"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {confirmPassword && !matches && (
                    <p className="text-sm text-muted-foreground">Doesn’t match yet.</p>
                  )}
                </div>
              </>
            )}

            <Button className="h-11 w-full text-[0.9375rem]" type="submit" disabled={isSubmitting || !canSubmit}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSetup ? 'Create vault' : 'Unlock'}
            </Button>
          </form>

          <p className="mt-8 text-sm text-muted-foreground">
            Signed in as <span className="text-foreground">{email}</span>.{' '}
            <button type="button" onClick={onSignOut} className="rounded font-medium text-foreground underline-offset-4 hover:underline">
              Sign out
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
