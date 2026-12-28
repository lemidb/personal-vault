import { useRef } from 'react';
import { format, isThisYear } from 'date-fns';
import { cn } from '@/lib/utils';
import type { DecryptedVaultEntry } from '@/types/vault';
import { TYPE_META, entrySubtitle, kindOf } from './categories';

interface EntryListProps {
  entries: DecryptedVaultEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const shortDate = (iso: string) => {
  const d = new Date(iso);
  return format(d, isThisYear(d) ? 'd MMM' : 'MMM yyyy');
};

/** Single-select listbox. Arrow keys move the selection, as in a native list. */
export const EntryList = ({ entries, selectedId, onSelect }: EntryListProps) => {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const move = (delta: number) => {
    const i = entries.findIndex((e) => e.id === selectedId);
    const next = entries[Math.min(entries.length - 1, Math.max(0, i + delta))];
    if (!next) return;
    onSelect(next.id);
    refs.current.get(next.id)?.focus();
  };

  return (
    <ul
      role="listbox"
      aria-label="Items"
      className="space-y-0.5 px-2 pb-6"
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          move(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {entries.map((entry) => {
        const meta = TYPE_META[kindOf(entry)];
        const Icon = meta.icon;
        const selected = entry.id === selectedId;
        const subtitle = entrySubtitle(entry);
        return (
          <li key={entry.id} role="presentation">
            <button
              ref={(el) => (el ? refs.current.set(entry.id, el) : refs.current.delete(entry.id))}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={selected || (!selectedId && entry === entries[0]) ? 0 : -1}
              onClick={() => onSelect(entry.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors focus-visible:outline-offset-[-2px]',
                selected ? 'bg-accent' : 'hover:bg-accent/60'
              )}
            >
              <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', meta.tone)}>
                <Icon className="h-[1.125rem] w-[1.125rem]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem] font-medium">{entry.title}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground">
                  {subtitle.hidden ? (
                    <>
                      <span aria-hidden="true" className="tracking-[0.04em]">••••••••</span>
                      <span className="sr-only">Hidden</span>
                    </>
                  ) : (
                    subtitle.text || meta.label
                  )}
                </span>
              </span>
              <span className="shrink-0 self-start pt-0.5 text-xs tabular-nums text-muted-foreground">
                {shortDate(entry.updated_at || entry.created_at)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};
