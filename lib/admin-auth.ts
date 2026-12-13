import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'cx_admin';
const SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
export const SESSION_SECONDS = SESSION_MS / 1000;

function sign(value: string): string {
  return createHmac('sha256', process.env.ADMIN_SESSION_SECRET || '').update(value).digest('hex');
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !process.env.ADMIN_SESSION_SECRET) return false;
  // Hash both sides so the comparison is constant length and constant time.
  const a = createHmac('sha256', 'cx').update(input).digest();
  const b = createHmac('sha256', 'cx').update(expected).digest();
  return timingSafeEqual(a, b);
}

export function makeToken(): string {
  const exp = String(Date.now() + SESSION_MS);
  return `${exp}.${sign(exp)}`;
}

function verifyToken(token?: string): boolean {
  if (!token || !process.env.ADMIN_SESSION_SECRET) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  if (sig.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(ADMIN_COOKIE)?.value);
}
