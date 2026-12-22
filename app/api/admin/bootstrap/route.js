// One-time setup: creates the 6 demo login accounts in Neon Auth with random passwords and
// returns them once. Only works when BOOTSTRAP_TOKEN is set in Vercel and matches; remove the
// env var afterwards. Accounts that already exist are skipped (their passwords are never shown).
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { getPool } from '../../../../lib/store.js';
import { USERS } from '../../../../public/domain.mjs';

export const dynamic = 'force-dynamic';

const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req) {
  const want = process.env.BOOTSTRAP_TOKEN || '';
  const got = new URL(req.url).searchParams.get('token') || '';
  if (want.length < 24 || !same(want, got)) return new Response('Not found', { status: 404 });
  const origin = new URL(req.url).origin;
  const pool = getPool();
  const existing = new Set((await pool.query('select lower(email) as e from neon_auth."user"')).rows.map((r) => r.e));
  const created = [];
  const skipped = [];
  for (const u of USERS) {
    if (existing.has(u.email)) { skipped.push(u.email); continue; }
    const password = 'Capex-' + randomBytes(9).toString('base64url');
    const r = await fetch(`${process.env.NEON_AUTH_BASE_URL}/sign-up/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({ email: u.email, password, name: u.name, callbackURL: origin + '/' }),
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); skipped.push(`${u.email}: ${r.status} ${t.slice(0, 200)}`); continue; }
    created.push({ role: u.role, email: u.email, password });
  }
  return Response.json({ created, skipped }, { headers: { 'cache-control': 'no-store' } });
}
