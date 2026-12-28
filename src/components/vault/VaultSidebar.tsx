import { Link } from 'react-router-dom';
import { KeyRound, Lock, LogOut, MoreHorizontal, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { VaultMark, Wordmark } from '@/components/brand/VaultMark';
import { ThemeToggle } from '@/context/theme-toggle';
import { cn } from '@/lib/utils';
import { CATEGORIES, type CategoryId } from './categories';
import { LockCountdown } from './LockCountdown';

interface AccountMenuProps {
  email?: string;
  onSignOut: () => void;
  align?: 'start' | 'end';
  side?: 'top' | 'bottom';
  /** Adds a "How your vault stays private" item; used where the sidebar isn't shown. */
  onShowSecurity?: () => void;
  children: React.ReactNode;
}

export const AccountMenu = ({ email, onSignOut, align = 'start', side = 'top', onShowSecurity, children }: AccountMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
    <DropdownMenuContent align={align} side={side} className="w-60">
      <DropdownMenuLabel className="font-normal">
        <span className="block text-xs text-muted-foreground">Signed in as</span>
        <span className="block truncate text-sm">{email}</span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      {onShowSecurity && (
        <DropdownMenuItem onClick={onShowSecurity} className="gap-2">
          <ShieldCheck className="h-4 w-4" />
          How your vault stays private
        </DropdownMenuItem>
      )}
      <DropdownMenuItem asChild>
        <Link to="/auth/change-password" className="gap-2">
          <KeyRound className="h-4 w-4" />
          Change account password
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onSignOut} className="gap-2">
        <LogOut className="h-4 w-4" />
        Sign out
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

interface VaultSidebarProps {
  category: CategoryId;
  onCategoryChange: (id: CategoryId) => void;
  counts: Record<CategoryId, number>;
  email?: string;
  onLock: () => void;
  onSignOut: () => void;
  onShowSecurity: () => void;
  className?: string;
}

export const VaultSidebar = ({ category, onCategoryChange, counts, email, onLock, onSignOut, onShowSecurity, className }: VaultSidebarProps) => (
  <aside className={cn('flex-col border-r bg-sidebar text-sidebar-foreground', className)}>
    <div className="flex h-16 items-center gap-2.5 px-5">
      <VaultMark className="h-8 w-8" />
      <Wordmark />
    </div>

    <nav aria-label="Categories" className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin">
      <ul className="space-y-0.5">
        {CATEGORIES.map(({ id, label, icon: Icon }) => {
          const active = id === category;
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onCategoryChange(id)}
                className={cn(
                  'flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-[0.9375rem] transition-colors',
                  active
                    ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                )}
              >
                <Icon className={cn('h-4 w-4', active && 'text-brass')} />
                <span className="flex-1 text-left">{label}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{counts[id] ?? 0}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>

    <div className="space-y-1 border-t p-3">
      <Button
        variant="ghost"
        onClick={onShowSecurity}
        aria-haspopup="dialog"
        className="h-9 w-full justify-start gap-3 px-2.5 font-normal text-sidebar-foreground/75 hover:text-sidebar-foreground"
      >
        <ShieldCheck className="h-4 w-4 text-brass" />
        Security details
      </Button>
      <Button
        variant="ghost"
        onClick={onLock}
        title="The vault also locks itself 5 minutes after you unlock it"
        className="h-9 w-full justify-start gap-3 px-2.5 font-normal text-sidebar-foreground/75 hover:text-sidebar-foreground"
      >
        <Lock className="h-4 w-4" />
        Lock vault
        <LockCountdown className="ml-auto text-xs" />
      </Button>
      <div className="flex items-center gap-1">
        <AccountMenu email={email} onSignOut={onSignOut}>
          <button
            type="button"
            className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[0.6875rem] font-semibold uppercase text-primary-foreground">
              {email?.[0] ?? '?'}
            </span>
            <span className="truncate">{email}</span>
            <MoreHorizontal className="ml-auto h-4 w-4 shrink-0" />
          </button>
        </AccountMenu>
        <ThemeToggle />
      </div>
    </div>
  </aside>
);
