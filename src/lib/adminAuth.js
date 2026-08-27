/**
 * Minimal admin authentication.
 *
 * Previously ANYONE could double-click the RSVP heading (or tap the gear
 * icon) and see every guest's RSVP, export it, or wipe it. This adds a
 * password gate: the couple sets ADMIN_PASSWORD in their environment, the
 * admin panel prompts for it, and a short-lived signed cookie is issued on
 * success. The RSVP GET/DELETE API routes reject requests without a valid
 * cookie.
 *
 * This is intentionally lightweight (no user accounts, no third-party auth
 * provider) since there's only ever one "admin" - the couple. If you want
 * stronger guarantees, swap this for a real auth provider (e.g. NextAuth).
 */

import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'wedding_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSecret() {
  // Falls back to a fixed dev-only string so local development doesn't
  // crash if the env var isn't set - always set ADMIN_SESSION_SECRET (and
  // ADMIN_PASSWORD) in production.
  return process.env.ADMIN_SESSION_SECRET || 'dev-only-insecure-secret';
}

function sign(payload) {
  return createHmac('sha256', getSecret()).update(payload).digest('hex');
}

export function createSessionToken() {
  const expires = Date.now() + SESSION_TTL_MS;
  const payload = `${expires}`;
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, signature] = token.split('.');
  const expected = sign(payload);
  const sigBuf = Buffer.from(signature || '', 'hex');
  const expectedBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return false;
  const expires = Number(payload);
  return Number.isFinite(expires) && Date.now() < expires;
}

export function checkPassword(candidate) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  const a = Buffer.from(String(candidate || ''));
  const b = Buffer.from(String(real));
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isAdminRequest(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
