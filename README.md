# ACCCapex · CAPEX Tracker (Phase 1 mock-up)

ระบบคุม CAPEX ของการเปิดสาขาร้านล้างรถ (Wash and Go, QW, JetX Moto) แบบ **preventive control**: ทุกใบเสนอราคา (quote) ถูกเทียบกับ Budget ก่อนเปิด PO ใน NAV ถ้าเกินเพดานต้องขออนุมัติก่อน

A CAPEX budget control mock-up for new car-wash branches. Every supplier quote is checked against the branch budget **before** a PO is opened in NAV; over-budget quotes are routed for approval.

> **Status:** Phase 1 prototype for a thesis, now running on **Next.js + Neon Postgres + Neon Auth**, deployed on Vercel. **Sample data only** (rounded placeholder budgets, made-up suppliers). Do not put real company BOQ or NAV figures in this repo: it is public.

## Flow

1. **BD** สร้างสาขาใหม่ เลือก layout, site grade, signage model, Machine Cost → ระบบสร้าง Budget ต่อ category อัตโนมัติ
2. **EN / จัดซื้อ** กรอก quote → ระบบแสดง Variance % และเพดานต่อรอง
3. Variance ≤ 5% ผ่านไปเปิด PO · 5-10% → **AC** อนุมัติ · เกิน 10% → **Management** อนุมัติ
4. **จัดซื้อ** เปิด PO ใน NAV แล้วแนบไฟล์ PO ในระบบ
5. **AC** upload ไฟล์ NAV รายสัปดาห์เพื่ออัปเดต Actual · Dashboard แสดง Budget vs Actual แยกแบรนด์

`Variance % = (Committed + Quote − Budget) / Budget × 100`

## Architecture

| Part | What |
| --- | --- |
| `app/` | Next.js App Router: `/` (the app shell), `/auth/sign-in`, API routes |
| `public/app.mjs` | Browser UI (renders and collects input only) |
| `public/domain.mjs` | Shared rules: categories, BOQ budget per model, variance %, approval tier. Used by browser and server |
| `lib/actions.js` | **Server-side permissions and business rules** for every change (who may create branch, quote, approve, open PO, upload NAV, edit budget, ack) |
| `lib/store.js` | Load/save to Neon Postgres, one transaction per action |
| `db/schema.sql` | Tables. Sample data is seeded automatically on first run |
| `proxy.js` | Every page and API needs a Neon Auth session |
| `mockup/index.html` | The original single-file mock-up (localStorage, no backend) |

Login is Neon Auth (managed Better Auth): passwords are never stored by this app. A login email maps to a role in the `app_users` table; an account without a row there gets no access. Self sign-up is disabled.

## Environment variables (set in Vercel, never committed)

See `.env.example`: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, and optional one-time `BOOTSTRAP_TOKEN`.

## Deployment

- Vercel project `acccapex` (region `sin1`), protected by Vercel Authentication (Deployment Protection). Share a deployment with people outside the Vercel account through a Shareable Link.
- Neon project `capex-tracker` (AWS Singapore) with Neon Auth on the `main` branch. Add every new app origin as a Neon Auth trusted domain.

## Local dev

```bash
npm install
cp .env.example .env.local   # fill in values from Neon
npm run dev
```

## Roles / บทบาท

| Role | Demo email | ทำอะไร (ตรวจสิทธิ์ที่ server) |
| --- | --- | --- |
| BD | `bd@demo.local` | สร้างสาขาใหม่ + cost bracket |
| EN (WAG/QW) | `en.wag@demo.local` | กรอก quote งานผู้รับเหมา/ระบบ ของ WAG และ QW เท่านั้น |
| EN (JetX) | `en.jx@demo.local` | กรอก quote ของ JetX Moto เท่านั้น |
| จัดซื้อ (Purchasing) | `pur@demo.local` | quote ทุก category, เปิด PO + แนบไฟล์, ขอแก้ Budget |
| AC (บัญชี) | `ac@demo.local` | upload NAV, อนุมัติ quote 5-10%, รับทราบการแก้ Budget, ตั้ง threshold, รีเซ็ตข้อมูลตัวอย่าง |
| Management | `mgt@demo.local` | อนุมัติ quote เกิน 10% และทุกการแก้ Budget |

Nobody can approve their own quote or budget request. Passwords are given to the owner separately, not stored in git.

## Not in Phase 1

ยังไม่เชื่อม NAV API หรือระบบ BD จริง, ไม่มีแจ้งเตือน email/LINE, ยังไม่มี Payback/ROI (อยู่ใน Phase ถัดไป)
