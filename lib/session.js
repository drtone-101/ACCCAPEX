// Resolve the signed-in Neon Auth user to an app role. All API routes call this first.
import { auth } from './auth.js';
import { HttpError } from './actions.js';

export async function currentUser(c) {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email?.toLowerCase();
  if (!email) throw new HttpError(401, 'กรุณาเข้าสู่ระบบ');
  const r = await c.query('select id, email, name, role, brands from app_users where lower(email) = $1', [email]);
  if (!r.rows[0]) throw new HttpError(403, 'บัญชีนี้ยังไม่ได้รับสิทธิ์ใช้งานระบบ (ไม่มี role)');
  return r.rows[0];
}

export function errorResponse(e) {
  const status = e instanceof HttpError ? e.status : 500;
  if (status === 500) console.error(e);
  return Response.json({ error: status === 500 ? 'เกิดข้อผิดพลาดที่ server' : e.message }, { status });
}
