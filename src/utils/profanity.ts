export const PROFANITY_WORDS = [
  'badword',
  'slur',
  'idiot',
  'stupid',
  'dumb',
  'hate',
  'kill',
  'suck',
  'loser',
  'trash',
  'crap',
  'hell',
  'damn',
];

export const UNDER_13_QUICK_CHAT_PHRASES = [
  'Good game!',
  'Well played!',
  'Join my group!',
  'Need help defending!',
  'Thanks!',
  'On my way!',
  'Awesome empire!',
  'Let us trade!',
];

export function containsProfanity(input: string): boolean {
  const normalized = input.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  return PROFANITY_WORDS.some((word) => {
    const re = new RegExp(`\\b${word}\\b`, 'i');
    return re.test(normalized) || input.toLowerCase().includes(word);
  });
}

export function filterProfanity(input: string): string {
  let out = input;
  for (const word of PROFANITY_WORDS) {
    const re = new RegExp(word, 'gi');
    out = out.replace(re, '*'.repeat(word.length));
  }
  return out;
}

export function validateUsername(raw: string): { ok: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 24) {
    return { ok: false, cleaned, error: 'Username must be 2 to 24 characters.' };
  }
  if (!/^[a-zA-Z0-9_ \-]+$/.test(cleaned)) {
    return { ok: false, cleaned, error: 'Use only letters, numbers, spaces, _ or -.' };
  }
  if (containsProfanity(cleaned)) {
    return { ok: false, cleaned, error: 'Username contains disallowed language.' };
  }
  return { ok: true, cleaned };
}

export function validateAccountUsername(raw: string): {
  ok: boolean;
  cleaned: string;
  lower: string;
  error?: string;
} {
  const cleaned = raw.trim();
  const lower = cleaned.toLowerCase();
  if (cleaned.length < 3 || cleaned.length > 20) {
    return { ok: false, cleaned, lower, error: 'Name must be 3 to 20 characters.' };
  }
  if (!/^[A-Za-z0-9_]+$/.test(cleaned)) {
    return { ok: false, cleaned, lower, error: 'Use only letters, numbers, or underscore (_).' };
  }
  if (containsProfanity(cleaned)) {
    return { ok: false, cleaned, lower, error: 'Name contains disallowed language.' };
  }
  return { ok: true, cleaned, lower };
}

export function usernameToInternalAuthEmail(username: string): string {
  const lower = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  return `${lower || 'ruler'}@emberthrone-users.invalid`;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  meetsMin: boolean;
}

export function computePasswordStrength(password: string): PasswordStrengthResult {
  if (password.length < 8) {
    return { score: 0, label: 'Too short', meetsMin: false };
  }
  let pts = 1;
  if (password.length >= 12) pts += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) pts += 1;
  if (/[0-9]/.test(password)) pts += 1;
  if (/[^A-Za-z0-9]/.test(password)) pts += 1;
  const clamped = Math.min(4, Math.max(1, pts)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };
  return { score: clamped, label: labels[clamped], meetsMin: true };
}

const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRecoveryCode(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let raw = '';
  for (let i = 0; i < 16; i++) {
    raw += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export async function sha256Hex(text: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest only when Web Crypto subtle is unavailable (e.g., insecure non-localhost origin)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`.repeat(4);
}

