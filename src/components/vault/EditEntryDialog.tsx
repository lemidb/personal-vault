import { useState, type ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AddPasswordForm } from '@/components/forms/AddPasswordForm';
import { AddNoteForm } from '@/components/forms/AddNoteForm';
import { AddApiKeyForm } from '@/components/forms/AddApiKeyForm';
import { AddLinkForm } from '@/components/forms/AddLinkForm';
import { AddImageForm } from '@/components/forms/AddImageForm';
import { useUpdateVaultEntry } from '@/services/useVault';
import type { ApiKeyData, DecryptedVaultEntry, VaultEntryData } from '@/types/vault';
import { kindOf } from './categories';
import { apiKeyFromNote } from './apiKeys';

interface EditEntryDialogProps {
    entry: DecryptedVaultEntry;
    /** Custom trigger; defaults to an icon button. */
    children?: ReactNode;
    /** Opens a note in the API key form, prefilled from its content, to move it to API keys. */
    convertToApiKey?: boolean;
}

export const EditEntryDialog = ({ entry, children, convertToApiKey }: EditEntryDialogProps) => {
    const [open, setOpen] = useState(false);
    const { mutate: updateEntry, isPending } = useUpdateVaultEntry();

    const handleSubmit = (updatedData: {
        title: string;
        type: string;
        data: any;
        tags?: string[];
        file?: File;
    }) => {
        updateEntry(
            {
                userId: entry.user_id,
                input: {
                    id: entry.id,
                    title: updatedData.title,
                    data: updatedData.data as VaultEntryData,
                    tags: updatedData.tags,
                    file: updatedData.file,
                    oldStoragePath: entry.storage_path || undefined,
                },
            },
            {
                onSuccess: () => {
                    setOpen(false);
                },
            }
        );
    };

    const renderForm = () => {
        if (convertToApiKey || kindOf(entry) === 'api_key') {
            return (
                <AddApiKeyForm
                    onSubmit={handleSubmit}
                    isLoading={isPending}
                    initialTitle={entry.title}
                    initialData={convertToApiKey ? apiKeyFromNote(entry) : (entry.data as ApiKeyData)}
                    initialTags={entry.tags}
                    submitLabel={convertToApiKey ? 'Move to API keys' : undefined}
                />
            );
        }

        switch (entry.type) {
            case 'password':
                return (
                    <AddPasswordForm
                        onSubmit={handleSubmit}
                        isLoading={isPending}
                        initialData={entry}
                    />
                );
            case 'note':
                return (
                    <AddNoteForm
                        onSubmit={handleSubmit}
                        isLoading={isPending}
                        initialData={entry}
                    />
                );
            case 'link':
                return (
                    <AddLinkForm
                        onSubmit={handleSubmit}
                        isLoading={isPending}
                        initialData={entry}
                    />
                );
            case 'image':
            case 'transaction_screenshot':
            case 'password_screenshot':
                return (
                    <AddImageForm
                        onSubmit={handleSubmit}
                        isLoading={isPending}
                        initialData={entry}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children ?? (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label="Edit item">
                        <Pencil className="h-4 w-4" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto scrollbar-thin">
                <DialogHeader>
                    <DialogTitle>{convertToApiKey ? `Move “${entry.title}” to API keys` : `Edit ${entry.title}`}</DialogTitle>
                    <DialogDescription>
                        {convertToApiKey
                            ? 'We filled in these fields from the note. Check them, then save. The key will stay hidden until you reveal it.'
                            : 'Changes are encrypted on this device before they’re saved.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2">
                    {renderForm()}
                </div>
            </DialogContent>
        </Dialog>
    );
};
