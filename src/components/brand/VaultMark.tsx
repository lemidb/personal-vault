import { cn } from '@/lib/utils';

interface VaultMarkProps {
  className?: string;
  /** Turn the wheel continuously, e.g. while a key is being derived. */
  spinning?: boolean;
  /** Draw the navy tile behind the wheel (app-icon form). */
  tile?: boolean;
}

/** The vault-door wheel. Brass on navy; matches public/icon.svg. */
export const VaultMark = ({ className, spinning = false, tile = true }: VaultMarkProps) => (
  <svg viewBox="0 0 512 512" className={cn('h-9 w-9 shrink-0', className)} aria-hidden="true">
    {tile && <rect width="512" height="512" rx="116" fill="#142033" />}
    <g className="vault-wheel" data-spinning={spinning}>
      <g fill="none" stroke="#C9A24A" strokeLinecap="round">
        <circle cx="256" cy="256" r="148" strokeWidth="30" />
        <g strokeWidth="26">
          <line x1="256" y1="256" x2="256" y2="108" />
          <line x1="256" y1="256" x2="384.2" y2="330" />
          <line x1="256" y1="256" x2="127.8" y2="330" />
        </g>
      </g>
      <g fill="#C9A24A">
        <circle cx="256" cy="256" r="46" />
        <circle cx="256" cy="72" r="24" />
        <circle cx="415.3" cy="348" r="24" />
        <circle cx="96.7" cy="348" r="24" />
      </g>
      <circle cx="256" cy="256" r="16" fill="#142033" />
    </g>
  </svg>
);

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn('text-[1.0625rem] font-semibold tracking-[-0.01em]', className)}>
    Duwa<span className="text-brass">Vault</span>
  </span>
);
