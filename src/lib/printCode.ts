import crypto from 'node:crypto';
import { SESSION_SECRET } from '@/lib/auth';

const PREFIX = 'MBPRINT:';

function sign(sessionId: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`print:${sessionId}`)
    .digest('hex')
    .slice(0, 32);
}

export function createPrintCode(sessionId: string): string {
  return `${PREFIX}${sessionId}.${sign(sessionId)}`;
}

export function parsePrintCode(code: string): string | null {
  if (typeof code !== 'string' || !code.startsWith(PREFIX)) return null;
  const payload = code.slice(PREFIX.length);
  const dotIdx = payload.lastIndexOf('.');
  if (dotIdx <= 0) return null;

  const sessionId = payload.slice(0, dotIdx);
  const sig = payload.slice(dotIdx + 1);
  if (!sessionId || sig.length !== 32) return null;

  const expected = sign(sessionId);
  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return null;
    return crypto.timingSafeEqual(a, b) ? sessionId : null;
  } catch {
    return null;
  }
}
