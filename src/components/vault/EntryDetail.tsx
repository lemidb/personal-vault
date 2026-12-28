import { useEffect, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  Maximize2,
  Pencil,
  ShieldAlert,
  Braces,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getDecryptedFileUrl } from '@/api/storage';
import { CLIPBOARD_CLEAR_MS, copySecret } from '@/lib/clipboard';
import { useVaultContext } from '@/contexts/VaultContext';
import type { ApiKeyData, DecryptedVaultEntry, ImageData, LinkData, NoteData, PasswordData } from '@/types/vault';
import { EditEntryDialog } from './EditEntryDialog';
import { TYPE_META, hostnameOf, isImageEntry, kindOf, looksLikeSecret } from './categories';
import { noteLooksLikeApiKey } from './apiKeys';

interface EntryDetailProps {
  entry: DecryptedVaultEntry;
  onDelete: (id: string, storagePath?: string) => void;
  isDeleting?: boolean;
}

const IconAction = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground" onClick={onClick} aria-label={label} title={label}>
    {children}
  </Button>
);

/** Copies a value; secrets are wiped from the clipboard after a short delay. */
const CopyAction = ({ value, label, secret }: { value: string; label: string; secret?: boolean }) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      if (secret) await copySecret(value);
      else await navigator.clipboard.writeText(value);
      setCopied(true);
      toast({
        title: `${label} copied`,
        description: secret ? `Your clipboard clears in ${CLIPBOARD_CLEAR_MS / 1000} seconds.` : undefined,
      });
    } catch {
      toast({ title: 'Couldn’t copy', description: 'Your browser blocked clipboard access.', variant: 'destructive' });
    }
  };

  return (
    <IconAction label={`Copy ${label.toLowerCase()}`} onClick={copy}>
      {copied ? <Check className="text-vault-note" /> : <Copy />}
    </IconAction>
  );
};

const Field = ({ label, children, actions }: { label: string; children: ReactNode; actions?: ReactNode }) => (
  <div className="flex items-center gap-3 px-4 py-3">
    <div className="min-w-0 flex-1">
      <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-[0.9375rem]">{children}</dd>
    </div>
    {actions && <div className="-mr-1.5 flex shrink-0 items-center">{actions}</div>}
  </div>
);

/** A field that stays masked until the user reveals it. Remounts hidden on every item and after every lock. */
const SecretField = ({ label, value, prose }: { label: string; value: string; prose?: boolean }) => {
  const [revealed, setRevealed] = useState(false);
  const noun = label.toLowerCase();

  return (
    <Field
      label={label}
      actions={
        <>
          <IconAction label={revealed ? `Hide ${noun}` : `Reveal ${noun}`} onClick={() => setRevealed((v) => !v)}>
            {revealed ? <EyeOff /> : <Eye />}
          </IconAction>
          <CopyAction value={value} label={label} secret />
        </>
      }
    >
      {revealed ? (
        <span className={cn('block whitespace-pre-wrap', prose ? 'max-w-[68ch] leading-relaxed' : 'secret break-all')}>{value}</span>
      ) : (
        <>
          <span aria-hidden="true" className="secret tracking-[0.04em] text-muted-foreground">••••••••••••</span>
          <span className="sr-only">Hidden</span>
        </>
      )}
    </Field>
  );
};

/** Free text that's shown openly unless it looks like it holds a secret. */
const TextField = ({ label, value }: { label: string; value: string }) =>
  looksLikeSecret(value) ? (
    <SecretField label={label} value={value} prose />
  ) : (
    <Field label={label}>
      <span className="whitespace-pre-wrap">{value}</span>
    </Field>
  );

const FieldGroup = ({ children }: { children: ReactNode }) => (
  <dl className="divide-y overflow-hidden rounded-xl border bg-card">{children}</dl>
);

const OpenLink = ({ url }: { url: string }) => (
  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground" asChild>
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open website" title="Open website">
      <ExternalLink />
    </a>
  </Button>
);

export const EntryDetail = ({ entry, onDelete, isDeleting }: EntryDetailProps) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const { masterKey } = useVaultContext();
  const kind = kindOf(entry);
  const meta = TYPE_META[kind];
  const Icon = meta.icon;
  const decryptFailed = !!(entry.data as { error?: string }).error;
  const imageMime = isImageEntry(entry) ? (entry.data as ImageData).mimeType : undefined;

  useEffect(() => {
    if (!masterKey || !entry.storage_path || !isImageEntry(entry)) {
      setImageUrl(null);
      setIsImageLoading(false);
      return;
    }

    let cancelled = false;
    let url: string | null = null;
    setIsImageLoading(true);
    setImageUrl(null);

    getDecryptedFileUrl(entry.user_id, entry.storage_path, imageMime || 'image/png', masterKey)
      .then((u) => {
        if (cancelled) return URL.revokeObjectURL(u);
        url = u;
        setImageUrl(u);
      })
      .catch((error) => console.error('Failed to load image:', error))
      .finally(() => !cancelled && setIsImageLoading(false));

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // entry.type/user_id are stable for a given storage_path
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.storage_path, imageMime, masterKey]);

  const download = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = (entry.data as ImageData).filename || 'image';
    link.click();
  };

  const renderFields = () => {
    if (decryptFailed) {
      return (
        <div className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div>
            <p className="font-medium">This item couldn’t be decrypted</p>
            <p className="mt-1 text-sm text-muted-foreground">
              It may have been saved with a different vault password. Its contents are still stored safely.
            </p>
          </div>
        </div>
      );
    }

    switch (kind) {
      case 'password': {
        const data = entry.data as PasswordData;
        return (
          <FieldGroup>
            <Field label="Username" actions={<CopyAction value={data.username} label="Username" />}>
              {data.username}
            </Field>
            <SecretField label="Password" value={data.password} />
            {data.url && (
              <Field label="Website" actions={<OpenLink url={data.url} />}>
                {hostnameOf(data.url)}
              </Field>
            )}
            {data.notes && <TextField label="Notes" value={data.notes} />}
          </FieldGroup>
        );
      }

      case 'api_key': {
        const data = entry.data as ApiKeyData;
        return (
          <FieldGroup>
            <SecretField label="Key" value={data.secret} />
            <Field label="Service">{data.service}</Field>
            {data.clientId && (
              <Field label="Client, project or API ID" actions={<CopyAction value={data.clientId} label="ID" />}>
                <span className="secret break-all">{data.clientId}</span>
              </Field>
            )}
            {data.notes && <TextField label="Notes" value={data.notes} />}
          </FieldGroup>
        );
      }

      case 'note': {
        const data = entry.data as NoteData;
        return (
          <div className="space-y-4">
            {noteLooksLikeApiKey(entry) && (
              <div className="flex flex-col gap-3 rounded-xl border border-brass/30 bg-[hsl(var(--brass-soft))] p-4 sm:flex-row sm:items-center">
                <Braces className="hidden h-5 w-5 shrink-0 text-brass sm:block" />
                <p className="flex-1 text-sm leading-relaxed">
                  <span className="font-medium">This note looks like an API key.</span>{' '}
                  <span className="text-muted-foreground">Move it to API keys to give the key its own hidden field.</span>
                </p>
                <EditEntryDialog entry={entry} convertToApiKey>
                  <Button variant="outline" size="sm" className="h-9 shrink-0 bg-background">
                    Move to API keys
                  </Button>
                </EditEntryDialog>
              </div>
            )}
            <FieldGroup>
              <SecretField label="Note" value={data.content} prose />
            </FieldGroup>
          </div>
        );
      }

      case 'link': {
        const data = entry.data as LinkData;
        return (
          <FieldGroup>
            <Field
              label="Address"
              actions={
                <>
                  <CopyAction value={data.url} label="Link" />
                  <OpenLink url={data.url} />
                </>
              }
            >
              <span className="break-all">{data.url}</span>
            </Field>
            {data.description && <TextField label="Description" value={data.description} />}
          </FieldGroup>
        );
      }

      default: {
        const data = entry.data as ImageData;
        return (
          <div className="space-y-4">
            <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl border bg-secondary/60">
              {isImageLoading ? (
                <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Decrypting image…
                </div>
              ) : imageUrl ? (
                <button type="button" onClick={() => setViewerOpen(true)} className="group block w-full" aria-label="View full size">
                  <img src={imageUrl} alt={entry.title} className="max-h-[420px] w-full object-contain" />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-background/90 px-2.5 py-1.5 text-xs font-medium opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" />
                    View full size
                  </span>
                </button>
              ) : (
                <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                  <ImageOff className="h-6 w-6" />
                  Image unavailable
                </div>
              )}
            </div>
            <FieldGroup>
              {data.description && <TextField label="Description" value={data.description} />}
              <Field
                label="File"
                actions={
                  imageUrl && (
                    <IconAction label="Download decrypted image" onClick={download}>
                      <Download />
                    </IconAction>
                  )
                }
              >
                {data.filename}
              </Field>
            </FieldGroup>
          </div>
        );
      }
    }
  };

  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex items-start gap-4">
        <div className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="break-words text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">{entry.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{meta.label}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <EditEntryDialog entry={entry}>
            <Button variant="outline" size="sm" className="h-9 gap-1.5">
              <Pencil />
              <span className="hidden sm:inline">Edit</span>
            </Button>
          </EditEntryDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Delete item" title="Delete item">
                <Trash2 />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{entry.title}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  The item{entry.storage_path ? ' and its encrypted file' : ''} will be permanently deleted. This can’t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep item</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(entry.id, entry.storage_path || undefined)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={isDeleting}
                >
                  Delete item
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      <div className="mt-8">{renderFields()}</div>

      {entry.tags?.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tags">
          {entry.tags.map((tag) => (
            <li key={tag} className="rounded-md border bg-card px-2 py-0.5 text-[0.8125rem] text-muted-foreground">
              {tag}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-[0.8125rem] text-muted-foreground">
        Created {format(new Date(entry.created_at), 'd MMM yyyy')}
        {entry.updated_at !== entry.created_at && `, last edited ${format(new Date(entry.updated_at), 'd MMM yyyy, HH:mm')}`}.
      </p>

      {imageUrl && (
        <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
          <DialogContent className="w-[94vw] max-w-6xl gap-0 overflow-hidden p-0">
            <DialogHeader className="flex-row items-center justify-between space-y-0 border-b px-5 py-3 pr-14">
              <div className="min-w-0">
                <DialogTitle className="truncate text-base">{entry.title}</DialogTitle>
                <DialogDescription className="truncate">{(entry.data as ImageData).filename}</DialogDescription>
              </div>
              <Button variant="outline" size="sm" onClick={download} className="shrink-0 gap-1.5">
                <Download />
                Download
              </Button>
            </DialogHeader>
            <div className="flex items-center justify-center bg-secondary/50 p-4">
              <img src={imageUrl} alt={entry.title} className="max-h-[78vh] max-w-full rounded-md object-contain" />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </article>
  );
};
