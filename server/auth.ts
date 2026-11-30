import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { sqlite } from './db.ts';

export type Role = 'farmer' | 'buyer' | 'logistics_partner' | 'trading_centre' | 'admin';

// Ephemeral in-memory fallback secret if SESSION_SECRET is not set in environment
const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.SESSION_SECRET || FALLBACK_SECRET;
}

export interface JwtPayload {
  sub: string;
  role: Role;
  name: string;
  lang: string;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signSessionToken(payload: Omit<JwtPayload, 'exp'>, ttlSeconds = 86400 * 7): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }),
  );
  const sig = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(`${header}.${body}`).digest(),
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as JwtPayload;
    if (!parsed.sub || !parsed.role || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthedRequest extends Request {
  user?: {
    id: string;
    role: Role;
    fullName: string;
    language: string;
    email: string;
    mobile: string;
    location: string;
  };
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifySessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }

  const row = sqlite
    .prepare('SELECT id, role, full_name, preferred_language, email, mobile, location, status FROM users WHERE id = ?')
    .get(decoded.sub) as
    | {
        id: string;
        role: Role;
        full_name: string;
        preferred_language: string;
        email: string;
        mobile: string;
        location: string;
        status: string;
      }
    | undefined;

  if (!row) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  if (row.status === 'suspended') {
    res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    return;
  }

  req.user = {
    id: row.id,
    role: row.role,
    fullName: row.full_name,
    language: row.preferred_language,
    email: row.email,
    mobile: row.mobile,
    location: row.location,
  };
  next();
}

export function requireRole(allowed: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowed.includes(req.user.role)) {
      res.status(403).json({
        error: `Access restricted. Required role: ${allowed.join(' or ')}. Current role: ${req.user.role}.`,
      });
      return;
    }
    next();
  };
}

// Lightweight per-IP rate limiter for API routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(maxRequests = 120, windowMs = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}
