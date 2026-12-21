# ACCCapex · CAPEX Tracker (Phase 1 mock-up)

ระบบคุม CAPEX ของการเปิดสาขาร้านล้างรถ (Wash and Go, QW, JetX Moto) แบบ **preventive control**: ทุกใบเสนอราคา (quote) ถูกเทียบกับ Budget ก่อนเปิด PO ใน NAV ถ้าเกินเพดานต้องขออนุมัติก่อน

A CAPEX budget control mock-up for new car-wash branches. Every supplier quote is checked against the branch budget **before** a PO is opened in NAV; over-budget quotes are routed for approval.

> **Status:** Phase 1 mock-up for a thesis. Single HTML file, sample data only, no backend. Data is stored in your browser's `localStorage`.

## Flow

1. **BD** สร้างสาขาใหม่ เลือก layout, site grade, signage model, Machine Cost → ระบบสร้าง Budget ต่อ category อัตโนมัติ
2. **EN / จัดซื้อ** กรอก quote → ระบบแสดง Variance % และเพดานต่อรอง
3. Variance ≤ 5% ผ่านไปเปิด PO · 5-10% → **AC** อนุมัติ · เกิน 10% → **Management** อนุมัติ
4. **จัดซื้อ** เปิด PO ใน NAV แล้วแนบไฟล์ PO ในระบบ
5. **AC** upload ไฟล์ NAV รายสัปดาห์เพื่ออัปเดต Actual · Dashboard แสดง Budget vs Actual แยกแบรนด์

`Variance % = (Committed + Quote − Budget) / Budget × 100`

## วิธีเปิด / How to open

- ดาวน์โหลดหรือ clone repo แล้วดับเบิลคลิก `index.html` เปิดใน browser (Chrome, Edge, Safari) ไม่ต้องติดตั้งอะไร
- Download or clone the repo and open `index.html` in any modern browser. No build step, no server.
- ต้องต่ออินเทอร์เน็ตเพื่อโหลดฟอนต์ Prompt จาก Google Fonts (ไม่มีก็ใช้งานได้ แค่ฟอนต์ต่างไป)
- รีเซ็ตข้อมูล demo: ล้าง site data / localStorage ของหน้านั้นใน browser

## Demo logins / บทบาท

หน้า login เลือก user แล้วพิมพ์ password อะไรก็ได้ (mock-up ไม่ตรวจและไม่เก็บรหัสผ่าน) สลับ user ได้ตลอดจากมุมขวาบน

| Role | Demo email | ทำอะไร |
| --- | --- | --- |
| BD | `bd@demo.local` | สร้างสาขาใหม่ + cost bracket |
| EN (WAG/QW) | `en.wag@demo.local` | กรอก quote งานก่อสร้าง/ระบบ ของ WAG และ QW |
| EN (JetX) | `en.jx@demo.local` | กรอก quote ของ JetX Moto |
| จัดซื้อ (Purchasing) | `pur@demo.local` | quote ป้าย/เครื่อง, เปิด PO, ขอแก้ Budget |
| AC (บัญชี) | `ac@demo.local` | Owner ระบบ, upload NAV, อนุมัติ 5-10%, รับทราบการแก้ Budget |
| Management | `mgt@demo.local` | อนุมัติเกิน 10% และทุกการแก้ Budget, ดู Dashboard |

## Files

| Path | What |
| --- | --- |
| `index.html` | Interactive mock-up (HTML + CSS + JS in one file) |
| `docs/capex-tracker-prd-phase1.md` | PRD Phase 1 (Thai/English) |

## Not in Phase 1

ยังไม่มี backend / database, ยังไม่เชื่อม NAV API หรือระบบ BD จริง, ไม่มี login ระดับ production, ไม่มีแจ้งเตือน email/LINE, ยังไม่มี Payback/ROI (อยู่ใน Phase ถัดไป)
