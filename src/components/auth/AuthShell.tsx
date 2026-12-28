import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { VaultMark, Wordmark } from '@/components/brand/VaultMark';
import { ThemeToggle } from '@/context/theme-toggle';

const facts = [
  {
    title: 'Encrypted in your browser',
    body: 'Your passwords, notes and files are locked on this device before anything is uploaded.',
  },
  {
    title: 'Your vault password stays with you',
    body: 'It creates your key on your device. It is never sent to or stored on our servers.',
  },
  {
    title: 'We can’t read your items',
    body: 'We only store them in encrypted form. Without your vault password, not even we can open them.',
  },
];

interface AuthShellProps {
  children: ReactNode;
  /** Optional slot above the form, e.g. a back link. */
  aside?: ReactNode;
}

/** Split layout for signed-out screens: a fixed navy brand panel beside the form. */
export const AuthShell = ({ children, aside }: AuthShellProps) => (
  <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <aside className="relative hidden overflow-hidden bg-[hsl(var(--panel))] text-[hsl(var(--panel-foreground))] lg:flex lg:flex-col lg:justify-between lg:p-12">
      <Link to="/" className="flex items-center gap-3 self-start rounded-md">
        <VaultMark className="h-9 w-9" />
        <Wordmark />
      </Link>

      {/* Oversized wheel bleeding off the panel edge: the one decorative move */}
      <VaultMark
        tile={false}
        className="pointer-events-none absolute -right-40 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 opacity-[0.07]"
      />

      <div className="relative max-w-md">
        <h2 className="text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.025em]">
          Everything is locked before it leaves your device.
        </h2>
        <dl className="mt-10 space-y-6">
          {facts.map((f) => (
            <div key={f.title} className="border-l-2 border-[#C9A24A]/50 pl-4">
              <dt className="font-medium">{f.title}</dt>
              <dd className="mt-1 text-[0.9375rem] leading-relaxed text-[hsl(var(--panel-muted))]">{f.body}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Keeps the headline block vertically centred between logo and bottom edge */}
      <div aria-hidden="true" className="h-9" />
    </aside>

    <main className="flex min-h-screen min-w-0 flex-col px-4 py-6 sm:px-8">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 rounded-md lg:invisible">
          <VaultMark className="h-8 w-8" />
          <Wordmark />
        </Link>
        <ThemeToggle />
      </div>
      <div className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-[400px]">
          {aside}
          {children}
        </div>
      </div>
    </main>
  </div>
);
