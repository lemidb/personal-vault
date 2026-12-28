import { Braces, CreditCard, FileText, Image, KeyRound, LayoutGrid, Link2, type LucideIcon } from 'lucide-react';
import type {
  ApiKeyData,
  DecryptedVaultEntry,
  ImageData,
  ItemKind,
  LinkData,
  NoteData,
  PasswordData,
  VaultType,
} from '@/types/vault';

export type CategoryId = 'all' | 'password' | 'api_key' | 'note' | 'link' | 'image' | 'transaction';

export interface Category {
  id: CategoryId;
  label: string;
  icon: LucideIcon;
  kinds: ItemKind[];
}

export const CATEGORIES: Category[] = [
  { id: 'all', label: 'All items', icon: LayoutGrid, kinds: [] },
  { id: 'password', label: 'Logins', icon: KeyRound, kinds: ['password'] },
  { id: 'api_key', label: 'API keys', icon: Braces, kinds: ['api_key'] },
  { id: 'note', label: 'Secure notes', icon: FileText, kinds: ['note'] },
  { id: 'link', label: 'Links', icon: Link2, kinds: ['link'] },
  { id: 'image', label: 'Images', icon: Image, kinds: ['image', 'password_screenshot'] },
  { id: 'transaction', label: 'Receipts', icon: CreditCard, kinds: ['transaction_screenshot'] },
];

export const isApiKeyData = (data: unknown): data is ApiKeyData =>
  (data as ApiKeyData | undefined)?.kind === 'api_key';

/** The kind shown to the user; API keys are stored as notes. */
export const kindOf = (entry: DecryptedVaultEntry): ItemKind =>
  entry.type === 'note' && isApiKeyData(entry.data) ? 'api_key' : entry.type;

interface TypeMeta {
  label: string;
  icon: LucideIcon;
  /** Tailwind classes for the icon tile; literal so the JIT picks them up. */
  tone: string;
}

export const TYPE_META: Record<ItemKind, TypeMeta> = {
  password: { label: 'Login', icon: KeyRound, tone: 'bg-vault-password/15 text-vault-password' },
  api_key: { label: 'API key', icon: Braces, tone: 'bg-vault-apikey/15 text-vault-apikey' },
  note: { label: 'Secure note', icon: FileText, tone: 'bg-vault-note/15 text-vault-note' },
  link: { label: 'Link', icon: Link2, tone: 'bg-vault-link/15 text-vault-link' },
  image: { label: 'Image', icon: Image, tone: 'bg-vault-image/15 text-vault-image' },
  password_screenshot: { label: 'Password screenshot', icon: Image, tone: 'bg-vault-image/15 text-vault-image' },
  transaction_screenshot: { label: 'Receipt', icon: CreditCard, tone: 'bg-vault-transaction/15 text-vault-transaction' },
};

export const IMAGE_TYPES: VaultType[] = ['image', 'password_screenshot', 'transaction_screenshot'];

export const isImageEntry = (entry: DecryptedVaultEntry) => IMAGE_TYPES.includes(entry.type);

/** Hostname for display; falls back to the raw string for malformed URLs instead of throwing. */
export const hostnameOf = (url?: string) => {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Prefixes of common API keys and tokens: OpenAI, Anthropic, Stripe, Google, GitHub, Slack, AWS, JWTs and others. */
const KEY_PREFIX = /^(sk-|sk_|pk_|rk_|whsec_|AIza|ya29\.|ghp_|gho_|ghu_|ghs_|ghr_|github_pat_|glpat-|xox[abprs]-|AKIA|ASIA|eyJ|hf_|npm_|SG\.)/;
const SECRET_ASSIGNMENT = /(key|secret|token|passw(or)?d|pwd|pin|api[_-]?id|client[_-]?id)\s*[:=]/i;
const PIN_LIKE = /^[\d\s-]{3,}$/;

const looksLikeSecretToken = (token: string) => {
  if (EMAIL.test(token)) return false;
  if (KEY_PREFIX.test(token)) return true;
  // Camera filenames such as IMG_20240101_123456.jpg are long and mixed but harmless
  if (/\.(png|jpe?g|gif|webp|heic|pdf)$/i.test(token)) return false;
  if (token.length >= 32) return true;
  // Long single words mixing letters and digits read as keys, not names
  return token.length >= 16 && /[a-z]/i.test(token) && /\d/.test(token);
};

/**
 * Whether a value could be a password, key, token or PIN. Errs towards true:
 * a hidden username costs a click, a leaked key costs far more.
 */
export const looksLikeSecret = (value: string) => {
  const text = value.trim();
  if (!text) return false;
  if (PIN_LIKE.test(text) || SECRET_ASSIGNMENT.test(text)) return true;
  return text.split(/\s+/).some(looksLikeSecretToken);
};

export interface Subtitle {
  text: string;
  /** True when the value was withheld; render a mask, never `text`. */
  hidden: boolean;
}

const guard = (value?: string): Subtitle =>
  value && looksLikeSecret(value) ? { text: '', hidden: true } : { text: value ?? '', hidden: false };

/**
 * One line describing the entry in the list. The list is visible at a glance,
 * so it never shows note bodies or anything that looks like a secret.
 */
export const entrySubtitle = (entry: DecryptedVaultEntry): Subtitle => {
  switch (kindOf(entry)) {
    case 'password':
      return guard((entry.data as PasswordData).username);
    case 'api_key':
      return guard((entry.data as ApiKeyData).service);
    case 'note':
      return { text: '', hidden: !!(entry.data as NoteData).content?.trim() };
    case 'link':
      return guard(hostnameOf((entry.data as LinkData).url));
    default: {
      const data = entry.data as ImageData;
      return guard(data.description || data.filename);
    }
  }
};

/**
 * Searchable text for an entry. Built from decrypted fields so search works on
 * usernames, URLs, note bodies and tags, not only titles. Secrets are excluded.
 */
const searchText = (entry: DecryptedVaultEntry): string => {
  const parts: (string | undefined)[] = [entry.title, ...(entry.tags ?? [])];
  switch (kindOf(entry)) {
    case 'password': {
      const d = entry.data as PasswordData;
      parts.push(d.username, d.url, d.notes);
      break;
    }
    case 'api_key': {
      const d = entry.data as ApiKeyData;
      parts.push(d.service, d.clientId, d.notes);
      break;
    }
    case 'note':
      parts.push((entry.data as NoteData).content);
      break;
    case 'link': {
      const d = entry.data as LinkData;
      parts.push(d.url, d.description);
      break;
    }
    default: {
      const d = entry.data as ImageData;
      parts.push(d.description, d.filename);
    }
  }
  return parts.filter(Boolean).join(' ').toLowerCase();
};

export const filterEntries = (
  entries: DecryptedVaultEntry[],
  category: CategoryId,
  query: string
): DecryptedVaultEntry[] => {
  const kinds = CATEGORIES.find((c) => c.id === category)?.kinds ?? [];
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return entries.filter((entry) => {
    if (kinds.length && !kinds.includes(kindOf(entry))) return false;
    if (!terms.length) return true;
    const text = searchText(entry);
    return terms.every((t) => text.includes(t));
  });
};

export const countByCategory = (entries: DecryptedVaultEntry[]): Record<CategoryId, number> => {
  const counts = { all: entries.length } as Record<CategoryId, number>;
  for (const c of CATEGORIES) {
    if (c.id !== 'all') counts[c.id] = entries.filter((e) => c.kinds.includes(kindOf(e))).length;
  }
  return counts;
};
