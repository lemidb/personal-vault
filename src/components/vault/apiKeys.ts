import type { ApiKeyData, DecryptedVaultEntry, NoteData } from '@/types/vault';
import { looksLikeSecret } from './categories';

const PROVIDERS: [RegExp, string][] = [
  [/^sk-ant-/, 'Anthropic'],
  [/^sk-(proj-)?/, 'OpenAI'],
  [/^AIza/, 'Google'],
  [/^(ghp_|gho_|ghu_|ghs_|github_pat_)/, 'GitHub'],
  [/^glpat-/, 'GitLab'],
  [/^xox[abprs]-/, 'Slack'],
  [/^(AKIA|ASIA)/, 'AWS'],
  [/^(sk|pk|rk)_(live|test)_/, 'Stripe'],
  [/^hf_/, 'Hugging Face'],
  [/^\d{6,}:[\w-]{30,}$/, 'Telegram'],
];

/** Names the provider from a key's well-known prefix, if it has one. */
export const guessService = (secret: string) =>
  PROVIDERS.find(([pattern]) => pattern.test(secret.trim()))?.[1] ?? '';

const ASSIGNMENT = /^\s*([\w .-]+?)\s*[:=]\s*(\S.*)$/;
const ID_NAME = /(^|[\s_.-])id$/i;
const SECRET_NAME = /(key|secret|token|hash|passw(or)?d)/i;

/**
 * Proposes API key fields for an existing note. Lines like `api_id = 123` and
 * `api_hash = abc` are split into fields; anything it can't place stays in the
 * secret, so nothing is lost. The user reviews the result before it's saved.
 */
export const apiKeyFromNote = (entry: DecryptedVaultEntry): ApiKeyData => {
  const content = ((entry.data as NoteData).content ?? '').trim();
  const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);

  let secret = '';
  let clientId = '';
  const rest: string[] = [];

  for (const line of lines) {
    const match = line.match(ASSIGNMENT);
    if (match && !clientId && ID_NAME.test(match[1])) clientId = match[2].trim();
    else if (match && !secret && SECRET_NAME.test(match[1])) secret = match[2].trim();
    else rest.push(line);
  }

  // Only split when the leftovers are plainly not secret; otherwise keep the whole note hidden
  const restText = rest.join('\n');
  if (!secret || looksLikeSecret(restText)) {
    secret = content;
    clientId = '';
  }
  const notes = secret === content ? '' : restText;

  return {
    kind: 'api_key',
    service: guessService(secret) || entry.title,
    secret,
    clientId: clientId || undefined,
    notes: notes || undefined,
  };
};

/** Whether a note probably holds an API key, so it's worth offering to move it. */
export const noteLooksLikeApiKey = (entry: DecryptedVaultEntry) => {
  const content = (entry.data as NoteData).content ?? '';
  return looksLikeSecret(content);
};
