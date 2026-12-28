export type VaultType =
  | 'password'
  | 'note'
  | 'link'
  | 'transaction_screenshot'
  | 'password_screenshot'
  | 'image';

export interface VaultEntry {
  id: string;
  user_id: string;
  type: VaultType;
  title: string;
  encrypted_data: string;
  storage_path: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface DecryptedVaultEntry extends Omit<VaultEntry, 'encrypted_data'> {
  data: VaultEntryData;
}

export type VaultEntryData =
  | PasswordData
  | NoteData
  | ApiKeyData
  | LinkData
  | ImageData;

export interface PasswordData {
  username: string;
  password: string;
  url?: string;
  notes?: string;
}

export interface NoteData {
  content: string;
}

/**
 * API keys are saved with type 'note' and told apart by `kind`, which lives inside
 * the encrypted payload. The server can't see which items are API keys, and no
 * database migration is needed.
 */
export interface ApiKeyData {
  kind: 'api_key';
  service: string;
  secret: string;
  clientId?: string;
  notes?: string;
}

/** What an item is, as shown to the user. Adds 'api_key' to the stored types. */
export type ItemKind = VaultType | 'api_key';

export interface LinkData {
  url: string;
  description?: string;
}

export interface ImageData {
  description?: string;
  filename: string;
  mimeType: string;
}

export interface VaultStats {
  password: number;
  note: number;
  link: number;
  transaction_screenshot: number;
  password_screenshot: number;
  image: number;
  total: number;
}

export interface CreateVaultEntryInput {
  type: VaultType;
  title: string;
  data: VaultEntryData;
  tags?: string[];
  file?: File;
}

export interface UpdateVaultEntryInput {
  id: string;
  title?: string;
  data?: VaultEntryData;
  tags?: string[];
  file?: File;
  oldStoragePath?: string;
}

