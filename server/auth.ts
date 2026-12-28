import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export const SESSION_COOKIE = 'luxora_session';
const SESSION_DAYS = 14;

export interface UserLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
  consentGiven: boolean;
  label?: string;
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  photoURL?: string;
  email_verified?: boolean;
  auth_provider?: string;
  role: string;
  country: string;
  country_code: string;
  dial_code: string;
  state: string;
  city: string;
  postal_code: string;
  address: string;
  location: UserLocation | null;
  created_at: string;
}

export interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
  sessionToken?: string;
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: number): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`).run(
    tokenHash,
    userId,
    expires
  );
  return { token, expiresAt: expires };
}

export function setSessionCookie(res: Response, token: string, expiresAt: string) {
  const maxAge = Math.max(0, new Date(expiresAt).getTime() - Date.now());
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=None',
    'Secure',
    'Partitioned',
    `Max-Age=${Math.floor(maxAge / 1000)}`,
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response) {
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=None',
    'Secure',
    'Partitioned',
    'Max-Age=0',
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function deleteSession(token: string) {
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
}

export function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = (req as Request & { cookies?: Record<string, string> }).cookies;
  if (cookies && cookies[SESSION_COOKIE]) {
    return cookies[SESSION_COOKIE];
  }
  return undefined;
}

function parseLocation(raw?: string | null): UserLocation | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as UserLocation;
    if (typeof obj?.latitude === 'number' && typeof obj?.longitude === 'number') return obj;
    return null;
  } catch {
    return null;
  }
}

export function getUserByToken(token: string | undefined): AuthenticatedUser | undefined {
  if (!token) return undefined;
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.photo_url, u.email_verified, u.auth_provider,
              u.role, u.country, u.country_code, u.dial_code,
              u.state, u.city, u.postal_code, u.address, u.location_json, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | (Omit<AuthenticatedUser, 'location' | 'email_verified' | 'photoURL'> & {
        photo_url: string | null;
        email_verified: number | null;
        location_json: string | null;
        expires_at: string;
      })
    | undefined;

  if (!row) return undefined;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return undefined;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    photoURL: row.photo_url || '',
    email_verified: Boolean(row.email_verified),
    auth_provider: row.auth_provider || 'local',
    role: isAdminEmail(row.email) ? 'admin' : row.role,
    country: row.country || 'India',
    country_code: row.country_code || 'IN',
    dial_code: row.dial_code || '+91',
    state: row.state || '',
    city: row.city || '',
    postal_code: row.postal_code || '',
    address: row.address || '',
    location: parseLocation(row.location_json),
    created_at: row.created_at,
  };
}

export function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (token) {
    req.sessionToken = token;
    req.user = getUserByToken(token);
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

export function isAdminEmail(email: string): boolean {
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length === 0) return false;
  return configured.includes(email.trim().toLowerCase());
}

export function isUserAdmin(user?: AuthenticatedUser): boolean {
  if (!user) return false;
  return user.role === 'admin' || isAdminEmail(user.email);
}

export function getAdminAccountCount(): number {
  const row = db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'admin'`).get() as { c: number };
  return Number(row?.c || 0);
}

export function canBootstrapAdmin(): boolean {
  const envConfigured = Boolean((process.env.ADMIN_EMAILS || '').trim());
  return !envConfigured && getAdminAccountCount() === 0;
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (!isUserAdmin(req.user)) {
    res.status(403).json({ error: 'Access denied. Only authorized admin accounts can access this panel.' });
    return;
  }
  next();
}

export function verifyCsrfHeader(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  // If authenticated via Bearer token, CSRF via ambient cookie does not apply
  if (req.headers.authorization?.startsWith('Bearer ')) {
    next();
    return;
  }
  const hasCookie = Boolean((req as Request & { cookies?: Record<string, string> }).cookies?.[SESSION_COOKIE]);
  if (!hasCookie) {
    next();
    return;
  }
  const customHeader = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (customHeader === 'luxora-web') {
    next();
    return;
  }
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === host) {
        next();
        return;
      }
    } catch {
      // fall through to reject
    }
  }
  res.status(403).json({ error: 'Invalid request origin.' });
}
