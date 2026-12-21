// What each role may see. Data outside the user's brands never leaves the server.
import { USERS } from '../public/domain.mjs';
import { seed } from '../public/domain.mjs';
import { resetTo } from './store.js';

export function viewFor(S, u) {
  const codes = new Set(S.branches.filter((b) => u.brands.includes(b.brand)).map((b) => b.code));
  const fin = (v) => (Number.isFinite(v) ? v : null);
  return {
    v: 4,
    session: u.id,
    me: { id: u.id, email: u.email, name: u.name, role: u.role, brands: u.brands },
    users: S.users.map((x) => ({ id: x.id, name: x.name, role: x.role, brands: x.brands })),
    tiers: S.tiers,
    seq: S.seq,
    branches: S.branches.filter((b) => codes.has(b.code)),
    quotes: S.quotes.filter((q) => codes.has(q.branch)).map((q) => ({ ...q, var: fin(q.var) })),
    nav: S.nav.filter((r) => codes.has(r.branch)),
    uploads: u.role === 'AC' || u.role === 'MGT' ? S.uploads : [],
    budgetReqs: S.budgetReqs.filter((r) => codes.has(r.branch)),
    audit: u.role === 'AC' || u.role === 'MGT' ? S.audit.slice(0, 300) : [],
    notes: S.notes.filter((n) => n.to === u.role || n.to === u.id).slice(0, 100),
  };
}

/** First run on an empty database: create the demo role table and the sample data. */
export async function ensureSeeded(c) {
  const r = await c.query("select 1 from settings where key = 'tiers'");
  if (r.rowCount) return;
  for (const u of USERS) {
    await c.query('insert into app_users (id, email, name, role, brands) values ($1,$2,$3,$4,$5) on conflict do nothing', [u.id, u.email, u.name, u.role, u.brands]);
  }
  await resetTo(c, seed());
}
