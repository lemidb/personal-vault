import { useEffect, useState } from 'react';
import { Braces, FileText, Image, KeyRound, Link2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AddPasswordForm } from '@/components/forms/AddPasswordForm';
import { AddNoteForm } from '@/components/forms/AddNoteForm';
import { AddApiKeyForm } from '@/components/forms/AddApiKeyForm';
import { AddLinkForm } from '@/components/forms/AddLinkForm';
import { AddImageForm } from '@/components/forms/AddImageForm';
import { useAddVaultEntry } from '@/services/useVault';
import { cn } from '@/lib/utils';
import type { CreateVaultEntryInput } from '@/types/vault';

export type NewItemKind = 'password' | 'api_key' | 'note' | 'link' | 'image';

const KINDS: { id: NewItemKind; label: string; icon: typeof KeyRound; tone: string }[] = [
  { id: 'password', label: 'Login', icon: KeyRound, tone: 'text-vault-password' },
  { id: 'api_key', label: 'API key', icon: Braces, tone: 'text-vault-apikey' },
  { id: 'note', label: 'Note', icon: FileText, tone: 'text-vault-note' },
  { id: 'link', label: 'Link', icon: Link2, tone: 'text-vault-link' },
  { id: 'image', label: 'Image', icon: Image, tone: 'text-vault-image' },
];

interface AddEntryDialogProps {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultKind?: NewItemKind;
  onCreated?: () => void;
}

export const AddEntryDialog = ({ userId, open, onOpenChange, defaultKind = 'password', onCreated }: AddEntryDialogProps) => {
  const [kind, setKind] = useState<NewItemKind>(defaultKind);
  const { mutate: addEntry, isPending } = useAddVaultEntry();

  useEffect(() => {
    if (open) setKind(defaultKind);
  }, [open, defaultKind]);

  const handleSubmit = (input: CreateVaultEntryInput) => {
    addEntry(
      { userId, input },
      {
        onSuccess: () => {
          onOpenChange(false);
          onCreated?.();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Encrypted on this device before it’s saved.</DialogDescription>
        </DialogHeader>

        <div role="radiogroup" aria-label="Item type" className="mt-2 grid grid-cols-5 gap-1.5 sm:gap-2">
          {KINDS.map(({ id, label, icon: Icon, tone }) => {
            const active = kind === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setKind(id)}
                className={cn(
                  'flex flex-col items-center gap-1.5 whitespace-nowrap rounded-lg border px-1 py-3 text-[0.8125rem] font-medium transition-colors sm:text-sm',
                  active
                    ? 'border-foreground/80 bg-accent text-foreground'
                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                )}
              >
                <Icon className={cn('h-5 w-5', active && tone)} />
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-2">
          {kind === 'password' && <AddPasswordForm onSubmit={handleSubmit} isLoading={isPending} />}
          {kind === 'api_key' && <AddApiKeyForm onSubmit={handleSubmit} isLoading={isPending} />}
          {kind === 'note' && <AddNoteForm onSubmit={handleSubmit} isLoading={isPending} />}
          {kind === 'link' && <AddLinkForm onSubmit={handleSubmit} isLoading={isPending} />}
          {kind === 'image' && <AddImageForm onSubmit={handleSubmit} isLoading={isPending} />}
        </div>
      </DialogContent>
    </Dialog>
  );
};
