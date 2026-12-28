import { ChevronDown, KeyRound, MonitorSmartphone, ServerOff } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { VaultMark } from '@/components/brand/VaultMark';

const PRINCIPLES = [
  {
    icon: MonitorSmartphone,
    title: 'Encrypted on your device first',
    body: 'Your passwords, notes and files are locked in this browser before anything is uploaded.',
  },
  {
    icon: KeyRound,
    title: 'Your vault password stays with you',
    body: 'It creates your encryption key right here on your device. It is never sent to or stored on our servers.',
  },
  {
    icon: ServerOff,
    title: 'We can’t read your items',
    body: 'We only store your items in scrambled, encrypted form. Without your vault password, not even we can open them.',
  },
];

const TECHNICAL = [
  ['Item encryption', 'AES-256-GCM with a fresh random 96-bit IV for every save.'],
  ['Key derivation', 'PBKDF2-SHA-256, 100,000 iterations, with a random 128-bit salt per account.'],
  ['Key hierarchy', 'A random 256-bit master key encrypts your items. Your vault password only unwraps that key, so the master key itself never leaves your device unencrypted.'],
  ['Files', 'Each image gets its own data key, which is wrapped by your master key before upload.'],
  ['Not encrypted', 'Item titles, tags, item types and timestamps are stored in plain text so your list can load. Avoid putting secrets in titles.'],
] as const;

interface SecurityDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SecurityDetailsDialog = ({ open, onOpenChange }: SecurityDetailsDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto scrollbar-thin">
      <DialogHeader className="text-left">
        <VaultMark className="mb-3 h-11 w-11" />
        <DialogTitle className="text-xl tracking-[-0.01em]">How your vault stays private</DialogTitle>
        <DialogDescription className="leading-relaxed">
          DuwaVault uses a zero-knowledge design: your items are locked with a key only you hold, so the service storing them can’t
          see what’s inside.
        </DialogDescription>
      </DialogHeader>

      <ul className="mt-2 space-y-4">
        {PRINCIPLES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--brass-soft))] text-brass">
              <Icon className="h-[1.125rem] w-[1.125rem]" />
            </span>
            <div>
              <p className="font-medium">{title}</p>
              <p className="mt-0.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="rounded-lg border border-brass/30 bg-[hsl(var(--brass-soft))] p-3.5 text-sm leading-relaxed">
        Because only you hold the key, we can’t recover your vault if you forget your vault password.
      </p>

      <Collapsible className="rounded-lg border">
        <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm font-medium hover:bg-accent/60">
          Technical details
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
          <dl className="space-y-3 border-t px-4 py-4 text-sm">
            {TECHNICAL.map(([term, detail]) => (
              <div key={term}>
                <dt className="font-medium">{term}</dt>
                <dd className="mt-0.5 leading-relaxed text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </DialogContent>
  </Dialog>
);
