// Load and save the CAPEX state (the same shape the mock-up used) from Neon Postgres.
import { Pool } from '@neondatabase/serverless';
import { CATS } from '../public/domain.mjs';

let pool;
export function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

/** Run fn(client) in one transaction, serialised with an advisory lock so actions never interleave. */
export async function tx(fn) {
  const c = await getPool().connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(42)');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

const num = (v) => (v == null ? v : Number(v));

export async function loadState(c) {
  const q = (sql) => c.query(sql).then((r) => r.rows);
  const [settings, branches, lines, quotes, files, nav, uploads, reqs, audit, notes, users] = await Promise.all([
    q('select key, value from settings'),
    q('select * from branches order by created_at, code'),
    q('select * from budget_lines'),
    q('select * from quotes order by n'),
    q('select id, quote_id, kind, name, size, type, (data is not null) as has_data from files order by id'),
    q('select * from nav_rows order by date, po'),
    q('select * from nav_uploads order by id desc'),
    q('select * from budget_reqs order by at, id'),
    q('select at, by, act, ref, detail from audit order by at desc, id desc limit 500'),
    q('select to_, at, text from notes order by at desc, id desc limit 300'),
    q('select * from app_users order by id'),
  ]);
  const set = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const S = {
    v: 4,
    session: null,
    tiers: set.tiers || { t1: 5, t2: 10 },
    seq: set.seq || { q: 0, po: 0, br: 0 },
    users: users.map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, brands: u.brands })),
    branches: branches.map((b) => {
      const budget = Object.fromEntries(CATS.map((cat) => [cat.id, 0]));
      lines.filter((l) => l.branch === b.code).forEach((l) => (budget[l.cat] = Number(l.amount)));
      return { id: b.code, code: b.code, name: b.name, brand: b.brand, prov: b.prov, layout: b.layout, grade: b.grade, model: b.model, biz: b.biz, machine: b.machine, stage: b.stage, createdAt: b.created_at, createdBy: b.created_by, updatedAt: b.updated_at, updatedBy: b.updated_by, budget };
    }),
    quotes: quotes.map((x) => {
      const fs = files.filter((f) => f.quote_id === x.id).map((f) => ({ id: String(f.id), kind: f.kind, name: f.name, size: f.size, type: f.type, hasData: f.has_data }));
      return {
        id: x.id, n: x.n, branch: x.branch, cat: x.cat, vendor: x.vendor, amt: Number(x.amt), by: x.created_by, at: x.at, status: x.status,
        reason: x.reason || '', var: x.var == null ? Infinity : x.var, tier: x.tier, budgetAt: num(x.budget_at), comAt: num(x.com_at),
        hist: x.hist || [], po: x.po || '', poAt: x.po_at, poBy: x.po_by, decision: x.decision,
        files: fs.filter((f) => f.kind === 'quote'), poFiles: fs.filter((f) => f.kind === 'po'),
      };
    }),
    nav: nav.map((r) => ({ po: r.po, quote: r.quote || '', branch: r.branch, cat: r.cat, vendor: r.vendor, amt: Number(r.amt), date: r.date, flags: r.flags || [] })),
    uploads: uploads.map((u) => ({ at: u.at, by: u.by, file: u.file, rows: u.rows, flags: u.flags })),
    budgetReqs: reqs.map((r) => ({ id: r.id, branch: r.branch, cat: r.cat, old: Number(r.old), new: Number(r.new), reason: r.reason, by: r.by, at: r.at, status: r.status, decision: r.decision, ack: r.ack })),
    audit: audit.map((a) => ({ at: a.at, by: a.by, act: a.act, ref: a.ref, detail: a.detail })),
    notes: notes.map((n) => ({ to: n.to_, at: n.at, text: n.text })),
  };
  S._new = { audit: [], notes: [], uploads: [] };
  return S;
}

async function upsert(c, table, rows, pk, cols) {
  if (!rows.length) return;
  const sets = cols.filter((k) => !pk.includes(k)).map((k) => `"${k}" = excluded."${k}"`).join(', ');
  const list = cols.map((k) => `"${k}"`).join(', ');
  await c.query(
    `insert into ${table} (${list}) select ${list} from jsonb_populate_recordset(null::${table}, $1::jsonb)
     on conflict (${pk.join(', ')}) do ${sets ? 'update set ' + sets : 'nothing'}`,
    [JSON.stringify(rows)]
  );
}
const fin = (v) => (Number.isFinite(v) ? v : null);

/** Persist every mutable entity in S (upsert) plus the append-only rows queued in S._new. */
export async function saveState(c, S) {
  await upsert(c, 'settings', [{ key: 'tiers', value: S.tiers }, { key: 'seq', value: S.seq }], ['key'], ['key', 'value']);
  await upsert(c, 'branches', S.branches.map((b) => ({ code: b.code, name: b.name, brand: b.brand, prov: b.prov, layout: b.layout, grade: b.grade, model: b.model, biz: b.biz, machine: b.machine, stage: b.stage, created_at: b.createdAt, created_by: b.createdBy, updated_at: b.updatedAt || null, updated_by: b.updatedBy || null })), ['code'], ['code', 'name', 'brand', 'prov', 'layout', 'grade', 'model', 'biz', 'machine', 'stage', 'created_at', 'created_by', 'updated_at', 'updated_by']);
  await upsert(c, 'budget_lines', S.branches.flatMap((b) => CATS.map((cat) => ({ branch: b.code, cat: cat.id, amount: b.budget[cat.id] || 0 }))), ['branch', 'cat'], ['branch', 'cat', 'amount']);
  await upsert(c, 'quotes', S.quotes.map((q) => ({ id: q.id, n: q.n, branch: q.branch, cat: q.cat, vendor: q.vendor, amt: q.amt, created_by: q.by, at: q.at, status: q.status, reason: q.reason || null, var: fin(q.var), tier: q.tier, budget_at: q.budgetAt, com_at: q.comAt, hist: q.hist || [], po: q.po || null, po_at: q.poAt || null, po_by: q.poBy || null, decision: q.decision || null })), ['id'], ['id', 'n', 'branch', 'cat', 'vendor', 'amt', 'created_by', 'at', 'status', 'reason', 'var', 'tier', 'budget_at', 'com_at', 'hist', 'po', 'po_at', 'po_by', 'decision']);
  await upsert(c, 'nav_rows', S.nav, ['po'], ['po', 'quote', 'branch', 'cat', 'vendor', 'amt', 'date', 'flags']);
  await upsert(c, 'budget_reqs', S.budgetReqs, ['id'], ['id', 'branch', 'cat', 'old', 'new', 'reason', 'by', 'at', 'status', 'decision', 'ack']);
  const n = S._new || { audit: [], notes: [], uploads: [] };
  if (n.audit.length) await c.query(`insert into audit (at, by, act, ref, detail) select at, by, act, ref, detail from jsonb_populate_recordset(null::audit, $1::jsonb)`, [JSON.stringify(n.audit)]);
  if (n.notes.length) await c.query(`insert into notes (to_, at, text) select to_, at, text from jsonb_populate_recordset(null::notes, $1::jsonb)`, [JSON.stringify(n.notes.map((x) => ({ to_: x.to, at: x.at, text: x.text })))]);
  if (n.uploads.length) await c.query(`insert into nav_uploads (at, by, file, rows, flags) select at, by, file, rows, flags from jsonb_populate_recordset(null::nav_uploads, $1::jsonb)`, [JSON.stringify(n.uploads)]);
  S._new = { audit: [], notes: [], uploads: [] };
}

/** Insert file rows (metadata, plus bytes when provided) for a quote. */
export async function insertFiles(c, quoteId, kind, files, by) {
  const out = [];
  for (const f of files || []) {
    let buf = null;
    if (f.data && typeof f.data === 'string') {
      const b64 = f.data.includes(',') ? f.data.split(',')[1] : f.data;
      buf = Buffer.from(b64, 'base64');
    }
    const r = await c.query('insert into files (quote_id, kind, name, size, type, data, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7) returning id', [quoteId, kind, String(f.name).slice(0, 200), buf ? buf.length : Math.max(0, f.size | 0), String(f.type || '').slice(0, 100), buf, by]);
    out.push({ id: String(r.rows[0].id), name: f.name, size: f.size, type: f.type, hasData: !!buf });
  }
  return out;
}

/** Wipe CAPEX data (not app_users) and write the given seed state. */
export async function resetTo(c, S) {
  await c.query('truncate files, quotes, budget_lines, nav_rows, nav_uploads, budget_reqs, audit, notes, branches, settings restart identity cascade');
  S._new = { audit: S.audit.slice().reverse(), notes: S.notes.slice().reverse(), uploads: S.uploads.slice().reverse() };
  await saveState(c, S);
  for (const q of S.quotes) {
    await insertFiles(c, q.id, 'quote', q.files, q.by);
    if (q.poFiles?.length) await insertFiles(c, q.id, 'po', q.poFiles, q.poBy || 'u4');
  }
}
