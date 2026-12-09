import { UserAccount } from '../types/gam';

const PBKDF2_ITERATIONS = 120000;
const SESSION_USER_KEY = 'philledger_active_user_session_v1';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const cleaned = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(password: string, saltBytes: Uint8Array, iterations: number): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const saltCopy = new Uint8Array(saltBytes.length);
  saltCopy.set(saltBytes);

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltCopy.buffer,
      iterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const saltHex = bytesToHex(salt);
  const hashHex = await derivePbkdf2Hex(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;

  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10000 || !saltHex || !expectedHex) {
    return false;
  }

  try {
    const saltBytes = hexToBytes(saltHex);
    const derivedHex = await derivePbkdf2Hex(password, saltBytes, iterations);
    return constantTimeEqual(derivedHex, expectedHex);
  } catch {
    return false;
  }
}

export function sanitizeUserAccount(row: {
  id: string;
  email: string;
  full_name: string;
  designation?: string | null;
  role?: string | null;
  created_at?: string | null;
  last_login_at?: string | null;
}): UserAccount {
  return {
    id: String(row.id),
    email: normalizeEmail(String(row.email)),
    full_name: String(row.full_name || '').trim() || normalizeEmail(String(row.email)),
    designation: String(row.designation || '').trim(),
    role: String(row.role || 'ACCOUNTING_STAFF'),
    created_at: row.created_at || undefined,
    last_login_at: row.last_login_at || undefined
  };
}

export function loadSessionUser(): UserAccount | null {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.email) {
      return null;
    }
    return sanitizeUserAccount(parsed);
  } catch {
    return null;
  }
}

export function saveSessionUser(user: UserAccount | null): void {
  try {
    if (!user) {
      sessionStorage.removeItem(SESSION_USER_KEY);
      return;
    }
    const safeUser = sanitizeUserAccount(user);
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(safeUser));
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}
