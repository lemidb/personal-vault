import { useEffect, useState } from 'react';
import { useVaultContext } from '@/contexts/VaultContext';
import { cn } from '@/lib/utils';

const URGENT_MS = 30_000;

/**
 * Time left before the vault locks itself, as m:ss. Kept in its own component so
 * the per-second tick re-renders only this text. Hidden from screen readers:
 * a value announced every second is noise; the 30-second toast covers it.
 */
export const LockCountdown = ({ className }: { className?: string }) => {
  const { expiresAt } = useVaultContext();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (expiresAt === null) return null;

  const left = Math.max(0, expiresAt - now);
  const seconds = Math.ceil(left / 1000);
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <span aria-hidden="true" className={cn('tabular-nums', left <= URGENT_MS ? 'font-medium text-destructive' : 'text-muted-foreground', className)}>
      {label}
    </span>
  );
};
