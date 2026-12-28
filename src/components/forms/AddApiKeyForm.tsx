import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { guessService } from '@/components/vault/apiKeys';
import type { ApiKeyData } from '@/types/vault';

const formSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  service: z.string().min(1, 'Service is required'),
  secret: z.string().min(1, 'Key is required'),
  clientId: z.string().optional(),
  notes: z.string().optional(),
  tags: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface AddApiKeyFormProps {
  onSubmit: (data: { title: string; type: 'note'; data: ApiKeyData; tags?: string[] }) => void;
  isLoading?: boolean;
  initialTitle?: string;
  initialData?: ApiKeyData;
  initialTags?: string[];
  submitLabel?: string;
}

export const AddApiKeyForm = ({ onSubmit, isLoading, initialTitle, initialData, initialTags, submitLabel }: AddApiKeyFormProps) => {
  const [showSecret, setShowSecret] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialTitle || '',
      service: initialData?.service || '',
      secret: initialData?.secret || '',
      clientId: initialData?.clientId || '',
      notes: initialData?.notes || '',
      tags: initialTags?.join(', ') || '',
    },
  });

  const handleSubmit = (data: FormData) => {
    const tags = data.tags
      ? data.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : undefined;

    onSubmit({
      title: data.title,
      // Stored as a note; `kind` inside the encrypted data marks it as an API key
      type: 'note',
      data: {
        kind: 'api_key',
        service: data.service.trim(),
        secret: data.secret.trim(),
        clientId: data.clientId?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
      },
      tags,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="OpenAI production key" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="secret"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Key or secret</FormLabel>
              <FormControl>
                <div className="relative">
                  <Textarea
                    rows={2}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Paste the key"
                    // Masks the text like a password input while still allowing multi-line secrets
                    className={cn('secret min-h-[44px] resize-none pr-11', !showSecret && '[-webkit-text-security:disc]')}
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      // Fill the service from a recognisable prefix, but never overwrite what the user typed
                      const guess = guessService(e.target.value);
                      if (guess && !form.getValues('service')) form.setValue('service', guess, { shouldValidate: true });
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showSecret ? 'Hide key' : 'Show key'}
                    aria-pressed={showSecret}
                    className="absolute right-1 top-1.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                    onClick={() => setShowSecret(!showSecret)}
                  >
                    {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="service"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Service or provider</FormLabel>
              <FormControl>
                <Input placeholder="OpenAI, Google, Anthropic…" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="clientId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client, project or API ID <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
              <FormControl>
                <Input spellCheck={false} className="secret" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
              <FormControl>
                <Textarea placeholder="Where it's used, limits, renewal date" className="min-h-[72px] resize-none" {...field} />
              </FormControl>
              <FormDescription>For descriptions only. Keep secrets in the key field, where they stay hidden.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tags <span className="font-normal text-muted-foreground">(comma-separated)</span></FormLabel>
              <FormControl>
                <Input placeholder="work, production" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitLabel ?? (initialData ? 'Save changes' : 'Save API key')}
        </Button>
      </form>
    </Form>
  );
};
