// Server-side business rules. Every mutation goes through here, so permissions are enforced
// on the server no matter what the browser sends.
import { CATS, CAT, BRANDS, LAYOUTS, GRADES, BIZ, PROVS, MACHINE, boq, modelLabel, modelsFor, fb, fp, pad, nowStr, seed, mkQuote, br, varPct, tierOf, APR, APN, cellOf } from '../public/domain.mjs';
import { insertFiles, resetTo } from './store.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const deny = (m = 'ไม่มีสิทธิ์ทำรายการนี้') => { throw new HttpError(403, m); };
const bad = (m) => { throw new HttpError(400, m); };
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const money = (v) => { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 1e10) bad('ยอดเงินไม่ถูกต้อง'); return Math.round(n * 100) / 100; };

const MAX_FILE_BYTES = 2_500_000; // per request, Vercel body limit is 4.5 MB
function checkFiles(files) {
  if (!Array.isArray(files)) return [];
  if (files.length > 10) bad('แนบได้ไม่เกิน 10 ไฟล์');
  const ok = /^(application\/pdf|image\/(png|jpeg|gif|webp)|application\/vnd\.(openxmlformats-officedocument\.spreadsheetml\.sheet|ms-excel)|text\/csv)?$/;
  const out = files.map((f) => {
    const type = str(f?.type, 100);
    if (!ok.test(type)) bad(`ไม่รองรับไฟล์ชนิด ${type || 'นี้'} (รับ PDF, รูป, Excel, CSV)`);
    const data = typeof f?.data === 'string' ? f.data : null;
    return { name: str(f?.name, 200) || 'file', size: Number(f?.size) || 0, type, data };
  });
  const total = out.reduce((a, f) => a + (f.data ? Math.ceil((f.data.length * 3) / 4) : 0), 0);
  if (total > MAX_FILE_BYTES) bad('ไฟล์รวมใหญ่เกิน 2.5 MB');
  return out;
}

function inScope(u, b) { return b && u.brands.includes(b.brand); }

export async function runAction(c, S, u, type, p = {}) {
  const log = (act, ref, detail) => { const a = { at: nowStr(), by: u.id, act, ref, detail }; S.audit.unshift(a); S._new.audit.push(a); };
  const note = (to, text) => { const n = { to, at: nowStr(), text }; S.notes.unshift(n); S._new.notes.push(n); };
  const role = u.role;
  const need = (...roles) => { if (!roles.includes(role)) deny(); };

  switch (type) {
    case 'createBranch': {
      need('BD');
      const brand = str(p.brand, 5);
      if (!BRANDS[brand] || !u.brands.includes(brand)) bad('แบรนด์ไม่ถูกต้อง');
      const name = str(p.name, 120); if (!name) bad('กรอกชื่อสาขา');
      if (!PROVS.includes(p.prov)) bad('เลือกจังหวัด');
      if (!LAYOUTS.includes(p.layout) || !GRADES.includes(p.grade) || !BIZ.includes(p.biz) || !(p.machine in MACHINE)) bad('ข้อมูลสาขาไม่ครบ');
      const model = Number(p.model); if (!modelsFor(brand).includes(model)) bad('Model ไม่ถูกต้อง');
      const cnt = S.branches.filter((b) => b.brand === brand).length + 1;
      let code = `${brand}-${pad(cnt, 3)}`; let k = cnt; while (br(S, code)) code = `${brand}-${pad(++k, 3)}`;
      const b = { id: code, code, name, brand, prov: p.prov, layout: p.layout, grade: p.grade, model, biz: p.biz, machine: p.machine, stage: 'new', createdAt: nowStr(), createdBy: u.id, budget: boq(brand, model, p.machine) };
      S.branches.push(b);
      log('สร้างสาขา', code, `${modelLabel(brand, model)}, Machine ${b.machine}, Budget ${fb(Object.values(b.budget).reduce((a, x) => a + x, 0))}`);
      note('EN', `สาขาใหม่ ${code} ${name} พร้อมรับ quote`); note('PUR', `สาขาใหม่ ${code} ${name} พร้อมรับ quote`);
      return { code };
    }
    case 'updateBranch': {
      need('BD');
      const b = br(S, p.code); if (!inScope(u, b)) bad('ไม่พบสาขา');
      const name = str(p.name, 120); if (!name) bad('กรอกชื่อสาขา');
      if (!PROVS.includes(p.prov)) bad('เลือกจังหวัด');
      if (!GRADES.includes(p.grade) || !BIZ.includes(p.biz)) bad('ข้อมูลสาขาไม่ครบ');
      const ch = [];
      for (const [k, v] of [['name', name], ['prov', p.prov], ['grade', p.grade], ['biz', p.biz]]) if (b[k] !== v) { ch.push(`${k}: ${b[k]} → ${v}`); b[k] = v; }
      if (!ch.length) bad('ไม่มีค่าที่เปลี่ยน');
      b.updatedAt = nowStr(); b.updatedBy = u.id;
      log('แก้ข้อมูลสาขา', b.code, ch.join(', '));
      return {};
    }
    case 'deleteBranch': {
      need('BD');
      const b = br(S, p.code); if (!inScope(u, b)) bad('ไม่พบสาขา');
      if (S.quotes.some((q) => q.branch === b.code) || S.budgetReqs.some((r) => r.branch === b.code) || S.nav.some((r) => r.branch === b.code)) bad('ลบไม่ได้: สาขานี้มี quote / คำขอแก้ Budget / ข้อมูล NAV แล้ว');
      await c.query('delete from branches where code = $1', [b.code]);
      S.branches = S.branches.filter((x) => x.code !== b.code);
      log('ลบสาขา', b.code, `${b.name} (${b.prov})`);
      return {};
    }
    case 'withdrawQuote': {
      need('EN', 'PUR');
      const q = S.quotes.find((x) => x.id === p.id); if (!q) bad('ไม่พบ quote');
      if (q.by !== u.id) deny('ถอนได้เฉพาะ quote ที่ตัวเองส่ง');
      if (q.status !== 'pending') bad('ถอนได้เฉพาะ quote ที่ยังรออนุมัติ');
      await c.query('delete from quotes where id = $1', [q.id]);
      S.quotes = S.quotes.filter((x) => x.id !== q.id);
      log('ถอน quote', `${q.id} · ${q.branch} · ${CAT[q.cat].name}`, `${fb(q.amt)} ${q.vendor}`);
      note(APR[q.tier], `${q.id} ${q.branch} ${CAT[q.cat].name} ถูกถอนโดยผู้ส่ง ไม่ต้องอนุมัติแล้ว`);
      return {};
    }
    case 'renegotiate': {
      need('EN', 'PUR');
      const b = br(S, p.branch); if (!inScope(u, b) || !CAT[p.cat]) bad('สาขาหรือ category ไม่ถูกต้อง');
      log('Renegotiate', `${b.code} · ${CAT[p.cat].name}`, `${str(p.vendor, 120)} เสนอ ${fb(money(p.amt))} เกินเพดาน กลับไปต่อรอง`);
      return {};
    }
    case 'submitQuote': {
      need('EN', 'PUR');
      const b = br(S, p.branch); if (!inScope(u, b)) deny('สาขานี้อยู่นอกแบรนด์ที่ท่านดูแล');
      const cat = CAT[p.cat]; if (!cat) bad('category ไม่ถูกต้อง');
      if (role === 'EN' && cat.own !== 'EN') deny('EN กรอก quote ได้เฉพาะงานผู้รับเหมาและงานระบบ');
      const vendor = str(p.vendor, 120); if (!vendor) bad('กรอกชื่อผู้รับเหมา/supplier');
      const amt = money(p.amt); if (amt <= 0) bad('กรอกยอด');
      const x = cellOf(S, b, cat.id); const v = varPct(x.bud, x.com + amt); const tier = tierOf(S, v);
      const reason = str(p.reason, 500);
      if (tier > 0 && !reason) bad('ใส่เหตุผลก่อนส่งขออนุมัติ');
      const files = checkFiles(p.files);
      const q = mkQuote(S, b, cat.id, vendor, amt, u.id, nowStr(), tier > 0 ? 'pending' : 'passed', reason);
      S._new.audit.push(S.audit[S.audit.length - 1]);
      q.hist = (Array.isArray(p.hist) ? p.hist : []).slice(0, 20).map((h) => ({ amt: money(h.amt), at: str(h.at, 20), note: str(h.note, 100) })).filter((h) => h.amt);
      q.files = [];
      if (tier > 0) note(APR[tier], `${q.id} ${b.code} ${cat.name} ${fb(amt)} (${fp(v)}) รออนุมัติ`);
      else note('PUR', `${q.id} ${b.code} ${cat.name} ผ่านแล้ว เปิด PO ได้`);
      if (b.stage === 'new') b.stage = 'build';
      q._files = files;
      return { id: q.id, status: q.status, tier };
    }
    case 'decideQuote': {
      need('AC', 'MGT');
      const q = S.quotes.find((x) => x.id === p.id); if (!q) bad('ไม่พบ quote');
      if (!inScope(u, br(S, q.branch))) deny();
      if (q.status !== 'pending') bad('quote นี้ถูกตัดสินไปแล้ว');
      if (q.by === u.id) deny('อนุมัติ quote ของตัวเองไม่ได้');
      if (APR[q.tier] !== role) deny('quote นี้ต้องให้ ' + APN[q.tier] + ' อนุมัติ');
      const approve = p.decision === 'approve'; const r = str(p.note, 500);
      if (!approve && !r) bad('Reject ต้องใส่เหตุผล');
      q.status = approve ? 'approved' : 'rejected'; q.decision = { by: u.id, at: nowStr(), note: r || 'อนุมัติ' };
      log(approve ? 'Approve' : 'Reject', `${q.id} · ${q.branch} · ${CAT[q.cat].name}`, `${fb(q.amt)} ${r}`);
      note(q.by, `${q.id} ${q.branch} ${CAT[q.cat].name}: ${approve ? 'Approved' : 'Rejected'} ${r}`);
      if (approve) note('PUR', `${q.id} Approved เปิด PO ได้`);
      return {};
    }
    case 'openPO': {
      need('PUR');
      const q = S.quotes.find((x) => x.id === p.id); if (!q) bad('ไม่พบ quote');
      if (!(q.status === 'passed' || q.status === 'approved') || q.po) bad('quote นี้ยังเปิด PO ไม่ได้');
      const files = checkFiles(p.files); if (!files.length) bad('แนบไฟล์ PO ที่เปิดจาก NAV ก่อน');
      const po = str(p.po, 40) || 'PO-' + pad(S.seq.po + 1, 5);
      S.seq.po++; q.po = po; q.poAt = nowStr(); q.poBy = u.id; q.poFiles = [];
      log('เปิด PO', `${q.id} · ${q.branch}`, `${po} ${fb(q.amt)} · ไฟล์ PO ${files.length}`);
      note('EN', `PO ${po} (${q.branch} ${CAT[q.cat].name}, ${q.vendor}) เปิดแล้ว ดูไฟล์ที่เมนู "PO ที่เปิดแล้ว"`);
      q._poFiles = files;
      return { po };
    }
    case 'navImport': {
      need('AC');
      const text = String(p.text || '').slice(0, 500_000);
      const lines = text.trim().split(/\r?\n/).filter(Boolean); if (lines.length < 2) bad('ไม่พบข้อมูลในไฟล์');
      const h = lines[0].split(',').map((s) => s.trim().toLowerCase()); const ix = (k) => h.indexOf(k);
      const rows = [];
      lines.slice(1, 2001).forEach((l) => {
        const cc = l.split(',').map((s) => s.trim()); const g = (k) => (ix(k) >= 0 ? cc[ix(k)] || '' : '');
        const r = { po: g('po_no').slice(0, 40), quote: g('quote_no').slice(0, 20), branch: g('branch_code').slice(0, 20), cat: g('category').slice(0, 40), vendor: g('vendor').slice(0, 120), amt: parseFloat(g('amount')) || 0, date: g('po_date').slice(0, 20), flags: [] };
        const catBy = CATS.find((x) => x.id === r.cat || x.name === r.cat); r.cat = catBy ? catBy.id : r.cat;
        const q = S.quotes.find((x) => x.id === r.quote);
        if (!r.quote || !q) r.flags.push('noquote');
        else { r.branch = q.branch; r.cat = q.cat; if (Math.abs(q.amt - r.amt) > 1) r.flags.push('diff'); if (q.status === 'pending' || q.status === 'rejected') r.flags.push('notapproved'); }
        if (!r.po || !br(S, r.branch) || !CAT[r.cat]) r.flags.push('bad');
        rows.push(r);
      });
      const good = rows.filter((r) => !r.flags.includes('bad'));
      S.nav = S.nav.filter((x) => !good.some((r) => r.po === x.po)).concat(good);
      good.forEach((r) => { const b = br(S, r.branch); if (b.stage === 'build' && CATS.every((cat) => !b.budget[cat.id] || cellOf(S, b, cat.id).act > 0)) b.stage = 'done'; });
      const nf = rows.filter((r) => r.flags.length).length; const file = str(p.file, 120) || 'วางข้อมูล CSV';
      const up = { at: nowStr(), by: u.id, file, rows: rows.length, flags: nf }; S.uploads.unshift(up); S._new.uploads.push(up);
      log('Upload NAV', file, `${rows.length} แถว, flag ${nf}`);
      if (nf) note('MGT', `NAV upload มี ${nf} PO ที่ถูก flag (ไม่มี quote / ยอดต่าง)`);
      return { rows };
    }
    case 'budgetRequest': {
      need('PUR');
      const b = br(S, p.branch); if (!inScope(u, b)) bad('สาขาไม่ถูกต้อง');
      const r = str(p.reason, 500); if (!r) bad('ใส่เหตุผลการแก้');
      const pend = new Set(S.budgetReqs.filter((x) => x.branch === b.code && x.status === 'pending').map((x) => x.cat));
      const ch = [];
      for (const [cat, val] of Object.entries(p.changes || {})) {
        if (!CAT[cat] || pend.has(cat)) continue;
        const v = money(val); if (v !== b.budget[cat]) ch.push([CAT[cat], b.budget[cat], v]);
      }
      if (!ch.length) bad('ไม่มีค่าที่เปลี่ยน');
      ch.forEach(([cat, o, v]) => {
        const id = 'BR-' + pad(++S.seq.br, 4);
        S.budgetReqs.push({ id, branch: b.code, cat: cat.id, old: o, new: v, reason: r, by: u.id, at: nowStr(), status: 'pending', decision: null, ack: null });
        log('ขอแก้ Budget', `${id} · ${b.code} · ${cat.name}`, `${fb(o)} → ${fb(v)} (${r})`);
        note('MGT', `${id} จัดซื้อขอแก้ Budget ${b.code} ${cat.name} ${fb(o)} → ${fb(v)} รออนุมัติ`);
        note('AC', `${id} จัดซื้อขอแก้ Budget ${b.code} ${cat.name} ${fb(o)} → ${fb(v)} (รอ Management อนุมัติ)`);
      });
      return { count: ch.length };
    }
    case 'budgetDecide': {
      need('MGT');
      const r0 = S.budgetReqs.find((x) => x.id === p.id); if (!r0) bad('ไม่พบคำขอ');
      if (r0.status !== 'pending') bad('คำขอนี้ถูกตัดสินไปแล้ว');
      if (r0.by === u.id) deny('อนุมัติคำขอของตัวเองไม่ได้');
      const approve = p.decision === 'approve'; const rs = str(p.note, 500);
      if (!approve && !rs) bad('Reject ต้องใส่เหตุผล');
      r0.status = approve ? 'approved' : 'rejected'; r0.decision = { by: u.id, at: nowStr(), note: rs || 'อนุมัติ' };
      if (approve) br(S, r0.branch).budget[r0.cat] = r0.new;
      log(approve ? 'อนุมัติแก้ Budget' : 'Reject แก้ Budget', r0.id, `${r0.branch} ${CAT[r0.cat].name} ${fb(r0.old)} → ${fb(r0.new)} ${rs}`);
      note(r0.by, `${r0.id} ${r0.branch} ${CAT[r0.cat].name}: ${approve ? 'Approved Budget เปลี่ยนแล้ว' : 'Rejected'} ${rs}`);
      if (approve) note('AC', `Management อนุมัติแก้ Budget ${r0.branch} ${CAT[r0.cat].name} ${fb(r0.old)} → ${fb(r0.new)} รอ AC รับทราบ`);
      return {};
    }
    case 'budgetAck': {
      need('AC');
      const r0 = S.budgetReqs.find((x) => x.id === p.id); if (!r0 || r0.status !== 'approved' || r0.ack) bad('ไม่มีรายการให้รับทราบ');
      r0.ack = { by: u.id, at: nowStr() };
      log('AC รับทราบ Budget', r0.id, `${r0.branch} ${CAT[r0.cat].name} ${fb(r0.old)} → ${fb(r0.new)}`);
      return {};
    }
    case 'setTiers': {
      need('AC');
      const t1 = Number(p.t1), t2 = Number(p.t2);
      if (!(t1 >= 0 && t2 > t1 && t2 <= 100)) bad('Tier 2 ต้องมากกว่า Tier 1');
      log('ตั้งค่า Tier', 'Approval tiers', `${S.tiers.t1}%/${S.tiers.t2}% → ${t1}%/${t2}%`);
      S.tiers = { t1, t2 };
      return {};
    }
    case 'resetDemo': {
      need('AC');
      const fresh = seed();
      await resetTo(c, fresh);
      const a = { at: nowStr(), by: u.id, act: 'รีเซ็ตข้อมูลตัวอย่าง', ref: 'demo', detail: '' };
      await c.query('insert into audit (at, by, act, ref, detail) values ($1,$2,$3,$4,$5)', [a.at, a.by, a.act, a.ref, a.detail]);
      return { reset: true };
    }
    case 'logout': {
      log('Logout', u.role, '');
      return {};
    }
    default:
      bad('unknown action');
  }
}

/** After saveState: write any files the action queued (needs the quote row to exist first). */
export async function flushFiles(c, S, u) {
  for (const q of S.quotes) {
    if (q._files) { await insertFiles(c, q.id, 'quote', q._files, u.id); delete q._files; }
    if (q._poFiles) { await insertFiles(c, q.id, 'po', q._poFiles, u.id); delete q._poFiles; }
  }
}
