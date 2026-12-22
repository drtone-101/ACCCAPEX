'use client';
import { useState } from 'react';
import { authClient } from '../../../lib/auth-client.js';

const DEMO = [
  ['BD', 'bd@demo.local'], ['EN (WAG/QW)', 'en.wag@demo.local'], ['EN (JetX)', 'en.jx@demo.local'],
  ['จัดซื้อ', 'pur@demo.local'], ['AC (บัญชี)', 'ac@demo.local'], ['Management', 'mgt@demo.local'],
];

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    // The Neon Auth client returns { error } for some failures and throws for HTTP errors, so map both.
    const explain = (e) => {
      const status = e?.status ?? e?.error?.status;
      const msg = String(e?.message || '');
      if (status === 401 || status === 400 || /invalid (email|password)|credentials/i.test(msg)) return 'Email หรือรหัสผ่านไม่ถูกต้อง';
      if (status === 403) return 'ระบบ login ไม่อนุญาตจากลิงก์นี้ ให้เปิดจาก https://acccapex.vercel.app';
      if (status === 429) return 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่';
      if (!status) return 'เชื่อมต่อระบบ login ไม่ได้ ลองใหม่อีกครั้ง';
      return `เข้าสู่ระบบไม่สำเร็จ (${status}) ${msg}`.trim();
    };
    try {
      const { error } = await authClient.signIn.email({ email: email.trim(), password });
      if (error) { setErr(explain(error)); return; }
      location.href = '/';
    } catch (e) {
      setErr(explain(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="proto">Prototype · ข้อมูลตัวอย่าง (Sample data) · ไม่ได้เชื่อม NAV / ระบบ BD จริง</div>
      <div className="login">
        <section className="hero">
          <div className="logo"><b>CAPEX</b><span>Tracker</span><small>Capital Budget Control · DRT</small></div>
          <h1 style={{ marginTop: 14 }}>ควบคุมงบก่อนเปิด PO</h1>
          <p>ควบคุมงบลงทุนสาขาใหม่ของ Wash and Go, QW และ JetX Moto ตั้งแต่ BD สร้างสาขา จนถึง Dashboard Budget vs Actual ทุกใบเสนอราคาถูกเทียบกับ Budget ก่อนจัดซื้อเปิด PO</p>
          <div className="flow"><span>BD สร้างสาขา</span><span>Budget อัตโนมัติจาก BOQ</span><span>EN/จัดซื้อ Quote Check</span><span className="r">เกิน 5% → AC · เกิน 10% → Management</span><span>จัดซื้อเปิด PO</span><span>AC upload NAV</span><span>Dashboard</span></div>
        </section>
        <section className="form">
          <h2>เข้าสู่ระบบ</h2>
          <p className="muted">ใช้บัญชีของฝ่ายตามที่ได้รับ (ไม่มีการสมัครเอง)</p>
          <div className="acc">
            {DEMO.map(([r, em]) => (
              <button type="button" key={em} className={em === email ? 'on' : ''} onClick={() => setEmail(em)}>{r}<small>{em}</small></button>
            ))}
          </div>
          <form onSubmit={submit}>
            <label htmlFor="em">Email</label>
            <input id="em" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label htmlFor="pw" className="mt">Password</label>
            <input id="pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {err && <p className="flag mt" role="alert">{err}</p>}
            <button className="pri mt" style={{ width: '100%' }} disabled={busy}>{busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</button>
          </form>
          <p className="small mt">สิทธิ์ของแต่ละฝ่ายตรวจที่ server ทุกครั้ง ข้อมูลเก็บใน Neon Postgres</p>
        </section>
      </div>
    </>
  );
}
