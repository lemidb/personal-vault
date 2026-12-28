/** How long a copied secret stays on the clipboard. */
export const CLIPBOARD_CLEAR_MS = 20_000;

let clearTimer: ReturnType<typeof setTimeout> | null = null;
let secretOnClipboard = false;

const wipe = async () => {
  try {
    await navigator.clipboard.writeText('');
    secretOnClipboard = false;
  } catch {
    // Browsers refuse clipboard writes while the tab is in the background; retry when it's back
    window.addEventListener('focus', () => void clearCopiedSecret(), { once: true });
  }
};

/** Copies a secret and schedules it to be wiped from the clipboard. */
export const copySecret = async (value: string) => {
  await navigator.clipboard.writeText(value);
  secretOnClipboard = true;
  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = setTimeout(() => void clearCopiedSecret(), CLIPBOARD_CLEAR_MS);
};

/**
 * Wipes the clipboard if a secret copied from the vault may still be on it.
 * Clipboard contents can't be read without a permission prompt, so this clears
 * unconditionally; anything copied elsewhere since then is lost too.
 */
export const clearCopiedSecret = async () => {
  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = null;
  if (secretOnClipboard) await wipe();
};
