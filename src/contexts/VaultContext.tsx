import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/services/useAuth';
import {
  deriveKeyEncryptionKey,
  generateMasterKey,
  generateSalt,
  wrapMasterKey,
  unwrapMasterKey,
} from '@/lib/crypto';
import { useToast } from '@/hooks/use-toast';
import { clearCopiedSecret } from '@/lib/clipboard';
import { vaultKeys } from '@/queries/vault';

/** The vault locks this long after it was unlocked, whatever the user is doing. */
const SESSION_MS = 5 * 60_000;
const WARN_BEFORE_MS = 30_000;

export type LockReason = 'manual' | 'timeout';

interface VaultContextType {
  isUnlocked: boolean;
  hasVaultAccount: boolean | null;
  masterKey: CryptoKey | null;
  checkVaultStatus: () => Promise<void>;
  setupVault: (password: string) => Promise<void>;
  unlockVault: (password: string) => Promise<void>;
  lockVault: (reason?: LockReason) => void;
  /** When the current session locks itself, as a timestamp; null while locked. */
  expiresAt: number | null;
  /** Why the vault last locked, so the unlock screen can explain a timeout. */
  lockReason: LockReason | null;
  isLoading: boolean;
}

const VaultContext = createContext<VaultContextType | undefined>(undefined);

export const VaultProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [lockReason, setLockReason] = useState<LockReason | null>(null);
  const [hasVaultAccount, setHasVaultAccount] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isUnlocked = masterKey !== null;

  const checkVaultStatus = async () => {
    if (!user) {
      setHasVaultAccount(null);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_vault_keys')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setHasVaultAccount(data !== null);
    } catch (error) {
      console.error('Error checking vault status:', error);
      toast({
        title: "Error checking vault",
        description: "Could not connect to the secure vault server.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      checkVaultStatus();
    } else {
      setMasterKey(null);
      setExpiresAt(null);
      setLockReason(null);
      setHasVaultAccount(null);
      setIsLoading(false);
    }
  }, [user]);

  const setupVault = async (password: string) => {
    if (!user) throw new Error("Must be logged in to setup vault.");
    setIsLoading(true);

    try {
      // 1. Generate new Master Key
      const newMasterKey = await generateMasterKey();

      // 2. Generate Salt & Derive KEK from password
      const salt = generateSalt();
      const kek = await deriveKeyEncryptionKey(password, salt);

      // 3. Wrap Master Key with KEK
      const { encryptedKeyBase64, ivBase64 } = await wrapMasterKey(newMasterKey, kek);

      // 4. Save to Database
      const { error } = await supabase.from('user_vault_keys').insert({
        user_id: user.id,
        salt,
        encrypted_master_key: encryptedKeyBase64,
        iv: ivBase64,
        auth_hash: 'v1' // Can be used for migrations later
      });

      if (error) throw error;

      setMasterKey(newMasterKey);
      setExpiresAt(Date.now() + SESSION_MS);
      setLockReason(null);
      setHasVaultAccount(true);

      toast({
        title: "Vault created",
        description: "Items you add are encrypted on this device before they’re saved.",
      });
    } catch (error: any) {
      // The setup screen shows the failure inline
      console.error('Error setting up vault:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const unlockVault = async (password: string) => {
    if (!user) throw new Error("Must be logged in to unlock vault.");
    setIsLoading(true);

    try {
      // 1. Fetch encrypted key and salt from DB
      const { data, error } = await supabase
        .from('user_vault_keys')
        .select('salt, encrypted_master_key, iv')
        .eq('user_id', user.id)
        .single();

      if (error || !data) throw new Error("Could not find your vault data.");

      // 2. Derive KEK from password and salt
      const kek = await deriveKeyEncryptionKey(password, data.salt);

      // 3. Unwrap Master Key
      // This will throw a generic "OperationError" if the password was wrong!
      const unwrappedKey = await unwrapMasterKey(
        data.encrypted_master_key,
        data.iv,
        kek
      );

      setMasterKey(unwrappedKey);
      setExpiresAt(Date.now() + SESSION_MS);
      setLockReason(null);
    } catch (error: any) {
      // The unlock screen shows the failure inline
      console.error('Error unlocking vault:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Drops the key, every decrypted item and any copied secret. Revealed fields
  // unmount with the vault view, so they come back hidden.
  const lockVault = useCallback(
    (reason: LockReason = 'manual') => {
      queryClient.removeQueries({ queryKey: vaultKeys.all });
      void clearCopiedSecret();
      setMasterKey(null);
      setExpiresAt(null);
      setLockReason(reason);
    },
    [queryClient]
  );

  // Checks against a deadline rather than trusting one long timer: background
  // tabs throttle timers, and a sleeping laptop doesn't run them at all.
  useEffect(() => {
    if (expiresAt === null) return;
    let warned = false;

    const check = () => {
      const left = expiresAt - Date.now();
      if (left <= 0) {
        lockVault('timeout');
      } else if (left <= WARN_BEFORE_MS && !warned) {
        warned = true;
        toast({ title: 'Your vault locks in 30 seconds', description: 'Save anything you’re editing. You’ll need your vault password to continue.' });
      }
    };

    const interval = setInterval(check, 1000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [expiresAt, lockVault, toast]);

  return (
    <VaultContext.Provider
      value={{
        isUnlocked,
        hasVaultAccount,
        masterKey,
        checkVaultStatus,
        setupVault,
        unlockVault,
        lockVault,
        expiresAt,
        lockReason,
        isLoading
      }}
    >
      {children}
    </VaultContext.Provider>
  );
};

export const useVaultContext = () => {
  const context = useContext(VaultContext);
  if (context === undefined) {
    throw new Error('useVaultContext must be used within a VaultProvider');
  }
  return context;
};
