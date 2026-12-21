# CAPEX Tracker PRD: Phase 1

Dec 21, 2026 · @Disraptor

Phase 1 ของ CAPEX Tracker คือ **mock up สำหรับ thesis** ที่แสดง flow ครบภายใน **2 สัปดาห์**: BD สร้างสาขาใหม่และกำหนด cost bracket → ระบบตั้ง budget ต่อ category → EN/จัดซื้อเทียบใบเสนอราคากับ budget เพื่อ renegotiate → ขออนุมัติถ้าเกิน 5% (AC ถึง 10%, เกิน 10% Management) → จัดซื้อเปิด PO → dashboard Budget vs Actual ใช้ mock data ไม่เชื่อมระบบจริง ครอบคลุมแบรนด์ QW, WAG (Wash and Go) และ JetX Moto

## 1. WHY: ปัญหาและเป้าหมาย

**Pain หลัก:** ไม่เห็น CAPEX ที่แท้จริงของแต่ละสาขาได้ทันเวลาว่าเกินงบหรือไม่ รู้ตัวอีกทีตอนปิดสาขาหรือปิดงบ ซึ่งแก้อะไรไม่ได้แล้ว

**สาเหตุ:**

- Budget อยู่ใน Excel ของจัดซื้อ แยกจาก NAV ที่จัดซื้อใช้เปิด PO
- ตอนได้ใบเสนอราคาจากผู้รับเหมาหรือ supplier ไม่มีตัวเลข budget ต่อ category ให้ EN/จัดซื้อใช้เป็นเพดานต่อรอง
- Cost bracket ที่ BD กำหนดตอนเลือกสาขา (signage model, machine cost) ไม่ได้ผูกกับ budget
- AC ต้องรวมตัวเลข Budget vs Actual ด้วยมือทุกเดือน

**เป้าหมาย Phase 1:** เปลี่ยนจาก *detect หลังเกิดเหตุ* เป็น **preventive control** คือทุกใบเสนอราคาถูกเทียบกับ budget ก่อนจัดซื้อเปิด PO ใช้เป็นเพดาน renegotiate และเห็น CAPEX จริงต่อสาขาได้ทันที

**Owner:** ฝ่ายบัญชี (AC)

## 2. WHO: ผู้ใช้และบทบาท

Phase 1 มี **login + role ต่อฝ่าย** (email + password, แบบ mock up) แต่ละฝ่ายเห็นและบันทึกเฉพาะงานของตัวเอง AC และ Management เห็นทุกแบรนด์ทุกโปรเจกต์ **BD เป็นต้นทางเสมอ** ไม่มีสาขาไหนมี budget ได้โดยไม่ผ่าน BD

| ฝ่าย | ทำอะไรในระบบ | อุปกรณ์ |
| --- | --- | --- |
| BD (ต้นทาง) | Create site ใหม่ กำหนด layout, site grade, signage model 1-5, Machine Cost bracket, Business Model ซึ่งเป็นตัวกำหนด budget ของสาขา | Desktop |
| EN (วิศวกรรม) | รับใบเสนอราคาจากผู้รับเหมา/supplier, เช็คเพดาน budget, renegotiate, ส่งขออนุมัติถ้าเกิน 5% | Desktop |
| จัดซื้อ (Purchasing) | รับใบเสนอราคาและ renegotiate เหมือน EN, **เปิด PO ใน NAV**, แก้ budget | Desktop |
| AC (บัญชี) | Owner ระบบ, upload ไฟล์ NAV, รับทราบทุกการแก้ budget, approve quote ที่เกิน 5-10%, เห็นทุกแบรนด์ | Desktop |
| Management (ผู้บริหาร) | Approve quote ที่เกิน 10% และทุกการแก้ budget, ดู dashboard ทุกแบรนด์ | Desktop + Mobile |

ภาษาใน UI: ไทย ใช้ศัพท์อังกฤษตามที่ทีมใช้จริง (PO, Budget, Actual, Variance)

## 3. WHAT: Features ใน Phase 1

มี 7 features เรียงตาม flow ของงานจริง ทุกตัวทำแบบ mock up ด้วยข้อมูลตัวอย่างจาก BOQ Excel

1. **Login + Role** email + password ต่อฝ่าย (BD, EN, จัดซื้อ, AC, Management) เห็นและบันทึกตามหน้าที่ AC และ Management เห็นทุกแบรนด์ทุกโปรเจกต์
2. **BD New-branch (ต้นทาง)** BD create site ใหม่: ชื่อ, จังหวัด, layout (Bay / Drive Thru), site grade A-D, signage investment model 1-5, Business Model แนะนำ (COCO / Franchise / JV / DOJV), Machine Cost (Normal / Expensive / Normal Franchise) ของจริงอาจเชื่อมระบบหลังบ้าน BD ภายหลัง
3. **Budget Setup อัตโนมัติ** ระบบดึง budget ต่อ category จาก cost bracket ที่ BD เลือก: signage model → งานก่อสร้าง/ป้าย ตาม BOQ, Machine Cost → ระบบเครื่อง จัดซื้อเท่านั้นที่แก้ budget ได้ ทุกการแก้ต้องส่งคำขอให้ Management อนุมัติก่อนมีผล และ AC ได้รับแจ้งให้รับทราบในระบบ ทุก transaction อยู่ใน history log (ใคร, เมื่อไร, ค่าเดิม, ค่าใหม่, เหตุผล, ผลอนุมัติ)
4. **Quote Check (เพดานต่อรอง)** EN หรือจัดซื้อกรอกใบเสนอราคา (สาขา, category, ผู้รับเหมา/supplier, ยอดก่อน VAT) ระบบแสดง budget คงเหลือ, ราคาสูงสุดที่รับได้โดยไม่ต้องขออนุมัติ และ Variance % ทันที เพื่อเอาไป renegotiate กับ supplier
5. **Approval** ถ้าต่อรองแล้วยังเกิน 5% ส่งขออนุมัติ (5-10% AC, เกิน 10% Management) สถานะ Pending / Approved / Rejected พร้อมเหตุผล แจ้งเตือนในระบบเท่านั้น
6. **PO + NAV Actual** จัดซื้อเปิด PO ใน NAV เฉพาะ quote ที่ผ่านแล้ว ใส่เลข quote ใน PO แล้ว drop ไฟล์ PO ที่เปิดแล้วเข้าระบบ ให้ EN และทีมที่เกี่ยวข้องดาวน์โหลดไปสื่อสารกับ supplier ได้ AC upload ไฟล์ NAV สัปดาห์ละครั้ง (Phase 1 ใช้ไฟล์ตัวอย่าง)
7. **Dashboard + กราฟ** กราฟแยกแบรนด์ (QW / WAG / JetX Moto) ไม่ต้องกด filter แสดง Avg. CAPEX per branch เทียบ budget average พร้อมกราฟภาพรวมที่ดูง่าย และ flag รายสาขาว่าเกินที่ cost bracket ไหน จาก ผรม./supplier รายไหน (รายละเอียดในหัวข้อ Dashboard ด้านล่าง) ผู้บริหารเปิดบนมือถือได้

ทุก action (แก้ budget, approve, reject) เก็บ audit log: ใคร, เมื่อไร, ค่าเดิม, ค่าใหม่

### Categories ที่ใช้ check

| กลุ่ม | Category | แหล่ง budget |
| --- | --- | --- |
| ผู้รับเหมา | งานพื้น | BOQ ตาม model |
| ผู้รับเหมา | งานโครงสร้างป้าย | BOQ ตาม model |
| ผู้รับเหมา | ระบบไฟ | BOQ ตาม model (sheet EE) |
| งานระบบ | ระบบลม | ยังไม่มีใน Excel (ดู Assumptions) |
| งานระบบ | ระบบกล้อง | BOQ ตาม model (sheet EE) |
| งานระบบ | ระบบน้ำ | BOQ ตาม model (sheet EE) |
| ป้าย | ระบบป้ายตกแต่ง | BOQ ตาม model |
| เครื่อง | ระบบเครื่อง (เครื่องล้างรถ) | ราคากลางที่บริษัทตกลง (ยังไม่มี sheet) |

### Dashboard (Management + AC)

Dashboard มีไว้ให้ AC และ Management เห็นภาพรวม CAPEX ของแต่ละสาขา ไม่ได้แสดง process จึงไม่มี tile CAPEX คาดการณ์หรือยอดรออนุมัติ กราฟแยกตามแบรนด์ (QW / WAG / JetX Moto) วางเรียงกันในหน้าเดียวโดยไม่ต้องกด filter ตัวเลข CAPEX ของแต่ละสาขาใช้ Actual จากไฟล์ NAV ถ้า category ไหนยังไม่มี Actual ใช้ Committed แทน (ไม่มีขั้น AC confirm ยอด)

| กราฟ / ส่วนแสดงผล | ตอบคำถาม |
| --- | --- |
| ต่อแบรนด์: Avg. CAPEX per branch (Actual) เทียบ budget average พร้อม % ที่เกิน | แบรนด์นี้เฉลี่ยต่อสาขาเกินงบกี่ % |
| ต่อแบรนด์: Bar chart Variance % รายสาขา เรียงจากเกินมากสุด มีเส้น threshold 5% | สาขาไหนเกิน และเกินเท่าไหร่ |
| เลือกสาขา: Budget vs Actual ต่อ cost bracket | สาขานี้เกินที่ category ไหน |
| ตาราง drill-down: สาขา → category → ผรม./supplier → PO | ผรม. รายไหนทำให้เกิน เช่น งานพื้น จาก ผรม. รายนี้ |

**Flag rule:** category ที่ Actual หรือ Committed เกิน Budget มากกว่า 5% ขึ้นธงแดง พร้อมชื่อ ผรม./supplier ที่มียอดสูงสุดใน category นั้น

## 4. Logic: Budget check และ Approval

ระบบเช็คที่ระดับ **สาขา × category** โดยนับยอดสะสม ไม่ใช่ PO ใบเดียว เพื่อกันการแตก PO เป็นใบเล็กๆ ให้ผ่านเกณฑ์

```latex
\text{Variance \%} = \frac{\text{Committed} + \text{Quote} - \text{Budget}}{\text{Budget}} \times 100
```

- **Budget** = ยอดของ category นั้นจาก cost bracket ที่ BD เลือก (หรือค่าที่จัดซื้อแก้และ Management อนุมัติแล้ว) ก่อน VAT
- **Committed** = ผลรวม quote ที่ผ่านแล้ว (ไม่เกิน 5% หรือ Approved) ของสาขาและ category นั้น
- **Quote** = ยอดใบเสนอราคาที่กำลังเช็ค
- **เพดานต่อรอง** = Budget × 1.05 − Committed คือราคาสูงสุดที่ EN/จัดซื้อรับได้โดยไม่ต้องขออนุมัติ

### Flow

1. BD create site ใหม่และเลือก cost bracket → ระบบสร้าง budget ต่อ category ให้สาขานั้น
2. EN หรือจัดซื้อได้ใบเสนอราคาจากผู้รับเหมาหรือ supplier → กรอกในระบบ
3. ระบบแสดงเพดานต่อรองและ Variance %
   - ≤ 5% → **ผ่าน** ไปขั้นเปิด PO ได้เลย
   - > 5% → EN/จัดซื้อ **renegotiate** กับ supplier แล้วกรอกราคาใหม่
4. ต่อรองแล้วยังเกิน 5% → ส่งขออนุมัติ (5-10% AC, เกิน 10% Management) → Approved หรือ Rejected (Rejected บังคับใส่เหตุผล)
5. **จัดซื้อเปิด PO ใน NAV** เฉพาะ quote ที่ผ่านหรือ Approved ใส่เลข quote ใน PO แล้วแนบไฟล์ PO ในระบบให้ทีมอื่นใช้สื่อสารกับ supplier
6. ทุกสัปดาห์ AC upload ไฟล์ NAV → อัปเดต Actual และ flag PO ที่ **ไม่มี quote** หรือ **ยอดต่างจาก quote**

### Approval rule (ยืนยันแล้ว)

| Variance % | Approver |
| --- | --- |
| ≤ 5% | ไม่ต้อง approve |
| > 5% ถึง 10% | AC (บัญชี) |
| > 10% | Management |

AC ปรับเกณฑ์ % ได้เองโดยไม่ต้องแก้ code การแก้ budget ไม่ใช้ tier นี้ ทุกครั้งต้องให้ Management อนุมัติ **ข้อควรระวัง:** AC เป็นทั้ง owner ระบบ (ตั้งเกณฑ์ %) และคน approve tier 5-10% ระบบจึงต้องเก็บทุกการเปลี่ยนเกณฑ์ไว้ใน history log ให้ Management ตรวจย้อนหลังได้

## 5. DONE: Success metrics และ Acceptance criteria

### Success metrics (ตัวเลขเป้าหมายเป็นร่าง รอยืนยัน)

| Metric | Baseline วันนี้ | Target | วัดจาก |
| --- | --- | --- | --- |
| Visibility: เห็น PO เกิน budget ภายในกี่วัน | รู้ตอนปิดงบ | ≤ 7 วัน (Phase 1 คือ 0 วัน เพราะเช็คก่อนเปิด PO) | วันที่ request vs วันที่ PO ใน NAV |
| PO เกิน 5% ที่ผ่าน approval | ไม่มี control | 100% | PO ใน NAV ที่ match กับ request Approved |
| Variance ตอนปิดสาขา | ไม่มี baseline | ภายใน +10% ของ budget | Dashboard รายสาขา |
| เวลาทำ report Budget vs Actual | ต้องวัดก่อน go-live | ≤ 1 ชม./เดือน | AC จับเวลาเอง |
| Management/AC เห็น CAPEX เฉลี่ยต่อสาขาจริง vs budget และ flag รายสาขาถึงระดับ cost bracket + ผรม./supplier | ไม่มี ต้องรวมตัวเลขด้วยมือ | 100% ของสาขาที่เกิน 5% ถูก flag พร้อมบอก category และ ผรม. ที่ทำให้เกิน เปิดดูได้ใน 1 หน้า | Dashboard |

### Acceptance criteria (Phase 1 ถือว่าเสร็จเมื่อ)

- [ ] Login ได้ครบ 5 role (BD, EN, จัดซื้อ, AC, Management) และเห็นข้อมูลตามสิทธิ์
- [ ] BD create site ใหม่ครบทุก field แล้วระบบสร้าง budget ต่อ category ตาม signage model และ Machine Cost
- [ ] EN/จัดซื้อกรอก quote แล้วเห็น budget คงเหลือ, เพดานต่อรอง และ Variance % ทันที
- [ ] Quote ที่เกิน 5% ไปถึง approver ถูกคน (AC ถึง 10%, เกิน 10% Management) และไม่มีใคร approve quote ของตัวเองได้
- [ ] Approve / Reject ได้ Reject ต้องมีเหตุผล ทุก action อยู่ใน audit log
- [ ] Upload ไฟล์ NAV ตัวอย่างแล้ว Actual อัปเดต และ flag PO ที่ไม่มี quote
- [ ] Dashboard แสดงกราฟแยกแบรนด์ Avg. CAPEX per branch vs budget average โดยไม่มี tile เชิง process (CAPEX คาดการณ์, ยอดรออนุมัติ) และเปิดบนมือถือได้
- [ ] Demo end-to-end ด้วย mock data อย่างน้อย 1 สาขาต่อแบรนด์
- [ ] Management/AC เห็น CAPEX เฉลี่ยต่อสาขาจริง vs budget เป็น % และกราฟภาพรวมในหน้าแรก
- [ ] ทุกสาขาที่เกิน 5% ถูก flag และ drill down ได้ถึง category + ผรม./supplier ที่ทำให้เกิน
- [ ] จัดซื้อแก้ budget แล้วต้องรอ Management อนุมัติก่อนมีผล AC ได้รับแจ้ง และทุก transaction อยู่ใน history log
- [ ] จัดซื้อแนบไฟล์ PO ที่เปิดแล้วได้ และทีมอื่นดาวน์โหลดได้

## 6. Scope: In / Out / Later

|  | Phase 1 (2 สัปดาห์, mock up) |
| --- | --- |
| **In** | Login + role ต่อฝ่าย, BD New-branch + cost bracket (signage model, Machine Cost), budget อัตโนมัติจาก BOQ, Quote check + เพดานต่อรอง, approval (AC / Management), เลข quote ใน PO + upload NAV ตัวอย่าง, การแก้ budget ผ่าน Management approval, แนบไฟล์ PO, dashboard + กราฟ + flag รายสาขา, audit log |
| **Out** | เชื่อมระบบหลังบ้าน BD จริง, เชื่อม NAV แบบ API, แจ้งเตือน email/LINE, Payback/ROI, ระบบ login ระดับ production (SSO, reset password) |

### Later (Phase 2)

- เชื่อมระบบหลังบ้าน BD ให้ site ใหม่ไหลเข้ามาเอง
- เชื่อม NAV แบบ API แทนการ upload ไฟล์
- Payback / ROI ต่อสาขา
- แจ้งเตือนผ่าน email/LINE

Phase 1 เป็น mock up สำหรับ thesis ข้อมูลทั้งหมดเป็นตัวอย่างจาก BOQ Excel และไฟล์ NAV ตัวอย่าง ไม่ใช้ตัดสินใจจริงจนกว่าจะเชื่อมระบบ

## 7. Limit: ข้อจำกัด, Assumptions และ Open items

### Limits

- **Timeline 2 สัปดาห์เสี่ยงขึ้น** เพราะ scope เพิ่ม 3 modules (login, BD, Machine Cost) ยังทำได้เพราะเป็น mock up ถ้าไม่ทัน ตัดก่อนตามลำดับ: dashboard drill-down → หน้ามือถือ
- **Control พึ่งวินัยของจัดซื้อ:** ระบบไม่ block NAV จัดซื้อยังเปิด PO ได้โดยไม่ผ่านระบบ ตัวป้องกันคือ weekly NAV upload ที่ flag PO ไม่มี quote (detect ภายใน 7 วัน)
- **Actual ล่าช้าได้สูงสุด 1 สัปดาห์** ตามรอบ upload
- ไม่มีข้อห้ามด้านข้อมูลเป็นพิเศษ

### Assumptions และ Open items

| # | เรื่อง | Assumption ที่ใช้ตอนนี้ | ต้องได้จาก |
| --- | --- | --- | --- |
| 1 | Signage model 1-5 ตรงกับ model ไหนใน BOQ (A1-A3, B1-B2, JetX standard1/2) | Map ตามลำดับใน sheet รูปแบบของmodel | เจ้านาย / BD ยืนยัน mapping |
| 2 | Machine Cost ตัวเลข 3 bracket | ยังไม่มี sheet ใช้ตัวเลขสมมติใน mock up | ไฟล์ Machine Cost |
| 3 | Business Model มีผลกับ budget ไหม | COCO / Franchise / JV / DOJV เป็นข้อมูลอ้างอิง ไม่เปลี่ยน budget ยกเว้นผ่าน Machine Cost (Normal Franchise) | เจ้านาย ยืนยัน |
| 4 | Category ระบบลม | ไม่อยู่ใน Excel ตั้ง budget = 0 จนกว่าจะมีตัวเลข (ทุก quote ระบบลมจะเข้า approval) | จัดซื้อ / EN |
| 5 | Cell #REF! / #VALUE! ใน BOQ Excel | ไม่ import cell ที่ error ใช้ค่าสมมติแทน | จัดซื้อ แก้ไฟล์ต้นทาง |
| 6 | ชื่อคน approve ฝั่ง AC และ Management | AC approve 5-10%, Management approve เกิน 10% และการแก้ budget | เจ้านาย |
| 7 | ตัวเลข success targets | 7 วัน visibility, 100% approval, close variance ภายใน +10%, report ≤ 1 ชม./เดือน | เจ้านาย ยืนยัน |
| 8 | Format ไฟล์ export NAV | ทำไฟล์ตัวอย่างเอง มีเลข PO, สาขา, ยอดเงิน, เลข quote | AC ส่งไฟล์จริง (Phase 2) |
| 9 | VAT | Budget และ quote เทียบกันแบบก่อน VAT | AC ยืนยัน |

### Next step

เคลียร์ข้อ 1, 2, 3 ก่อนเริ่ม build เพราะเป็นตัวผูก BD กับ budget ซึ่งเป็นแกนของ mock up ข้ออื่นเริ่มด้วย assumption แล้วแก้ทีหลังได้
