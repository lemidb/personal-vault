import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Lock, MoreHorizontal, Plus, Search, X } from 'lucide-react';
import { useAuth } from '@/services/useAuth';
import { useVaultEntries, useDeleteVaultEntry } from '@/services/useVault';
import { useVaultRealtime } from '@/hooks/useRealtime';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useVaultContext } from '@/contexts/VaultContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { VaultMark, Wordmark } from '@/components/brand/VaultMark';
import { AddEntryDialog, type NewItemKind } from '@/components/layout/AddEntryDialog';
import { VaultUnlock } from '@/components/vault/VaultUnlock';
import { VaultSidebar, AccountMenu } from '@/components/vault/VaultSidebar';
import { EntryList } from '@/components/vault/EntryList';
import { EntryDetail } from '@/components/vault/EntryDetail';
import { SecurityDetailsDialog } from '@/components/vault/SecurityDetailsDialog';
import { LockCountdown } from '@/components/vault/LockCountdown';
import { CATEGORIES, countByCategory, filterEntries, type CategoryId } from '@/components/vault/categories';
import { ThemeToggle } from '@/context/theme-toggle';
import { cn } from '@/lib/utils';

const NEW_KIND_FOR: Partial<Record<CategoryId, NewItemKind>> = {
  password: 'password',
  api_key: 'api_key',
  note: 'note',
  link: 'link',
  image: 'image',
  transaction: 'image',
};

const SEARCH_SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

const Dashboard = () => {
  const { user, loading: authLoading, signOut, isAuthenticated } = useAuth();
  const { isUnlocked, lockVault } = useVaultContext();
  const navigate = useNavigate();
  const isWide = useMediaQuery('(min-width: 1024px)');
  const searchRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryId>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  // However the vault locked, nothing from the session survives into the next one
  useEffect(() => {
    if (isUnlocked) return;
    setSelectedId(null);
    setSearch('');
    setAddOpen(false);
    setSecurityOpen(false);
  }, [isUnlocked]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth');
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Enable realtime updates
  useVaultRealtime(user?.id);

  const { data: entries = [], isLoading: entriesLoading } = useVaultEntries(user?.id);
  const { mutate: deleteEntry, isPending: isDeleting } = useDeleteVaultEntry();

  const query = useDeferredValue(search);
  const counts = useMemo(() => countByCategory(entries), [entries]);
  const visible = useMemo(() => filterEntries(entries, category, query), [entries, category, query]);
  const selected = visible.find((e) => e.id === selectedId) ?? null;
  const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label;

  // On wide screens the detail pane is always showing something when it can
  useEffect(() => {
    if (isWide && !selected && visible.length) setSelectedId(visible[0].id);
  }, [isWide, selected, visible]);

  // Ctrl/Cmd+K or "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea, [contenteditable="true"]');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleDelete = (id: string, storagePath?: string) => {
    if (!user) return;
    deleteEntry({ userId: user.id, id, storagePath }, { onSuccess: () => setSelectedId(null) });
  };

  // lockVault also drops decrypted items and wipes any copied secret
  const handleLock = () => lockVault();

  const handleSignOut = async () => {
    lockVault();
    await signOut();
    navigate('/auth');
  };

  const changeCategory = (id: CategoryId) => {
    setCategory(id);
    setSelectedId(null);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <VaultMark className="h-12 w-12" spinning />
      </div>
    );
  }

  if (!user) return null;

  if (!isUnlocked) {
    return <VaultUnlock email={user.email} onSignOut={handleSignOut} />;
  }

  const vaultEmpty = !entriesLoading && entries.length === 0;

  const listBody = entriesLoading ? (
    <div className="space-y-1 px-2" aria-label="Loading items">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2.5 py-2.5">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  ) : vaultEmpty ? (
    <div className="px-6 py-14">
      <VaultMark tile={false} className="h-12 w-12 opacity-80" />
      <h2 className="mt-5 text-lg font-semibold">Your vault is empty</h2>
      <p className="mt-1.5 max-w-xs text-[0.9375rem] leading-relaxed text-muted-foreground">
        Add a login, note, link or image. Each item is encrypted on this device before it’s saved.
      </p>
      <Button className="mt-6 gap-1.5" onClick={() => setAddOpen(true)}>
        <Plus />
        Add your first item
      </Button>
    </div>
  ) : visible.length === 0 ? (
    <div className="px-6 py-14">
      <h2 className="font-semibold">{query ? `No items match “${query}”` : `No ${categoryLabel?.toLowerCase()} yet`}</h2>
      <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
        {query ? 'Search looks at titles, usernames, websites, notes and tags.' : 'Items you add here will show up in this list.'}
      </p>
      {query ? (
        <Button variant="outline" size="sm" className="mt-5" onClick={() => setSearch('')}>
          Clear search
        </Button>
      ) : (
        <Button variant="outline" size="sm" className="mt-5 gap-1.5" onClick={() => setAddOpen(true)}>
          <Plus />
          New item
        </Button>
      )}
    </div>
  ) : (
    <EntryList entries={visible} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <VaultSidebar
        className="hidden w-64 shrink-0 md:flex"
        category={category}
        onCategoryChange={changeCategory}
        counts={counts}
        email={user.email}
        onLock={handleLock}
        onSignOut={handleSignOut}
        onShowSecurity={() => setSecurityOpen(true)}
      />

      {/* Item list */}
      <section className="flex min-w-0 flex-1 flex-col lg:w-[400px] lg:flex-none lg:border-r" aria-label="Vault items">
        {/* Compact header for small screens */}
        <div className="flex h-14 items-center justify-between border-b px-4 md:hidden">
          <span className="flex items-center gap-2.5">
            <VaultMark className="h-7 w-7" />
            <Wordmark />
          </span>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button variant="ghost" size="sm" className="h-9 gap-1.5 px-2" onClick={handleLock} aria-label="Lock vault" title="Lock vault">
              <Lock />
              <LockCountdown className="text-xs" />
            </Button>
            <AccountMenu email={user.email} onSignOut={handleSignOut} onShowSecurity={() => setSecurityOpen(true)} align="end" side="bottom">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Account">
                <MoreHorizontal />
              </Button>
            </AccountMenu>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 pb-3 pt-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearch('');
              }}
              placeholder={`Search ${category === 'all' ? 'vault' : categoryLabel?.toLowerCase()}`}
              aria-label="Search items"
              className="h-10 bg-card pl-9 pr-14 [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="kbd pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:inline-flex">{SEARCH_SHORTCUT}</kbd>
            )}
          </div>
          <Button className="h-10 gap-1.5 px-3.5" onClick={() => setAddOpen(true)}>
            <Plus />
            <span className="hidden sm:inline">New</span>
            <span className="sr-only sm:hidden">New item</span>
          </Button>
        </div>

        {/* Category chips stand in for the sidebar on small screens */}
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 scrollbar-hide md:hidden">
          {CATEGORIES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeCategory(id)}
              aria-pressed={category === id}
              className={cn(
                'h-8 shrink-0 rounded-full border px-3 text-sm transition-colors',
                category === id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground'
              )}
            >
              {label}
              <span className="ml-1.5 tabular-nums opacity-70">{counts[id]}</span>
            </button>
          ))}
        </div>

        {!vaultEmpty && !entriesLoading && (
          <div className="flex items-baseline justify-between px-5 pb-2 pt-1 text-[0.8125rem] text-muted-foreground">
            <span>{query ? `Results in ${categoryLabel?.toLowerCase()}` : categoryLabel}</span>
            <span className="tabular-nums">{visible.length}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto scrollbar-thin">{listBody}</div>
      </section>

      {/* Detail pane (wide screens) */}
      <section className="hidden min-w-0 flex-1 overflow-y-auto scrollbar-thin lg:block" aria-label="Item details">
        {selected ? (
          <EntryDetail key={selected.id} entry={selected} onDelete={handleDelete} isDeleting={isDeleting} />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-center text-[0.9375rem] text-muted-foreground">
            {entriesLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : vaultEmpty ? 'Items you add will open here.' : 'Select an item to see its details.'}
          </div>
        )}
      </section>

      {/* Detail sheet (narrow screens) */}
      <Sheet open={!isWide && !!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-xl">
          <SheetTitle className="sr-only">{selected?.title ?? 'Item'}</SheetTitle>
          <SheetDescription className="sr-only">Item details</SheetDescription>
          {selected && <EntryDetail key={selected.id} entry={selected} onDelete={handleDelete} isDeleting={isDeleting} />}
        </SheetContent>
      </Sheet>

      <SecurityDetailsDialog open={securityOpen} onOpenChange={setSecurityOpen} />

      <AddEntryDialog
        userId={user.id}
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultKind={NEW_KIND_FOR[category] ?? 'password'}
      />
    </div>
  );
};

export default Dashboard;
