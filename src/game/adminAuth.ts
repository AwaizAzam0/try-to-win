export const ADMIN_ROUTE_SLUG = 'awaizdeveloperyesvibecoderyeah';

const PBKDF2_ITERATIONS = 120_000;
const USERNAME_SALT_HEX = 'ade9aae69827a9b79824613d4333372b';
const USERNAME_HASH_HEX = '855b827fa059a3f86c4c7c2c994ccfb8dded8d091323786934c0856a9b9be6e4';
const PASSWORD_SALT_HEX = '23d1558877a486c0ce84426b1daafecb';
const PASSWORD_HASH_HEX = '51ee8e60bb60041014645af8e0862b10c73c8906c1456c73241c64db5338c39f';

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const buffer = new ArrayBuffer(clean.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/** Constant-time comparison for equal-length hex digests. */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Derives a 256-bit PBKDF2-HMAC-SHA256 hex digest using Web Crypto. */
export async function derivePbkdf2Hex(
  secret: string,
  saltHex: string,
  iterations = PBKDF2_ITERATIONS
): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

/** Verifies admin username and password against salted PBKDF2-SHA256 digests. */
export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const u = username.trim();
  if (!u || !password) return false;
  const [uDigest, pDigest] = await Promise.all([
    derivePbkdf2Hex(u, USERNAME_SALT_HEX, PBKDF2_ITERATIONS),
    derivePbkdf2Hex(password, PASSWORD_SALT_HEX, PBKDF2_ITERATIONS),
  ]);
  const userOk = timingSafeEqualHex(uDigest, USERNAME_HASH_HEX);
  const passOk = timingSafeEqualHex(pDigest, PASSWORD_HASH_HEX);
  return userOk && passOk;
}

export interface LocationLike {
  pathname: string;
  search: string;
  hash: string;
}

/** Returns true when the current URL points to the unlisted admin unlock route. */
export function isAdminLocation(loc?: LocationLike): boolean {
  const target = loc ?? (typeof window !== 'undefined' ? window.location : null);
  if (!target) return false;
  const cleanPath = target.pathname
    .replace(/\/index\.html$/, '')
    .replace(/\.html$/, '')
    .replace(/\/+$/, '');
  const hashClean = target.hash.replace(/\/+$/, '');
  const params = new URLSearchParams(target.search);
  return (
    cleanPath.endsWith(`/${ADMIN_ROUTE_SLUG}`) ||
    hashClean === `#/${ADMIN_ROUTE_SLUG}` ||
    params.get('page') === ADMIN_ROUTE_SLUG
  );
}

/** Builds the clean game root URL from either the normal app path or the admin route. */
export function buildGameUrlFromAdmin(loc?: LocationLike): string {
  const target = loc ?? (typeof window !== 'undefined' ? window.location : null);
  if (!target) return '/';
  const slugPattern = new RegExp(`/${ADMIN_ROUTE_SLUG}(?:/index\\.html|\\.html)?/?$`);
  const cleanPath = target.pathname
    .replace(slugPattern, '')
    .replace(/\/index\.html$/, '')
    .replace(/\/+$/, '');
  const params = new URLSearchParams(target.search);
  if (params.get('page') === ADMIN_ROUTE_SLUG) {
    params.delete('page');
  }
  const qs = params.toString();
  const base = cleanPath === '' ? '/' : `${cleanPath}/`;
  return qs ? `${base}?${qs}` : base;
}

/** Simple in-memory cooldown limiter after repeated failed login attempts. */
export class AdminLoginLimiter {
  private failures = 0;
  private lockedUntilMs = 0;
  private readonly maxAttempts: number;
  private readonly lockoutMs: number;

  constructor(maxAttempts = 5, lockoutMs = 10_000) {
    this.maxAttempts = maxAttempts;
    this.lockoutMs = lockoutMs;
  }

  getRemainingLockSeconds(nowMs = Date.now()): number {
    if (nowMs >= this.lockedUntilMs) return 0;
    return Math.ceil((this.lockedUntilMs - nowMs) / 1000);
  }

  isLocked(nowMs = Date.now()): boolean {
    return nowMs < this.lockedUntilMs;
  }

  recordFailure(nowMs = Date.now()): void {
    this.failures += 1;
    if (this.failures >= this.maxAttempts) {
      this.lockedUntilMs = nowMs + this.lockoutMs;
      this.failures = 0;
    }
  }

  recordSuccess(): void {
    this.failures = 0;
    this.lockedUntilMs = 0;
  }
}
