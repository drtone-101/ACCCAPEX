import { tx } from '../../../../lib/store.js';
import { currentUser, errorResponse } from '../../../../lib/session.js';
import { HttpError } from '../../../../lib/actions.js';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  try {
    const { id } = await params;
    if (!/^\d{1,18}$/.test(id)) throw new HttpError(400, 'bad id');
    const f = await tx(async (c) => {
      const u = await currentUser(c);
      const r = await c.query('select f.name, f.type, f.data, b.brand from files f join quotes q on q.id = f.quote_id join branches b on b.code = q.branch where f.id = $1', [id]);
      const row = r.rows[0];
      if (!row || !row.data) throw new HttpError(404, 'ไม่มีไฟล์จริง (ไฟล์ตัวอย่างจำลอง)');
      if (!u.brands.includes(row.brand)) throw new HttpError(403, 'ไม่มีสิทธิ์เปิดไฟล์นี้');
      return row;
    });
    const inline = /^(application\/pdf|image\/)/.test(f.type || '');
    return new Response(f.data, {
      headers: {
        'content-type': f.type || 'application/octet-stream',
        'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
        'x-content-type-options': 'nosniff',
        'content-security-policy': 'sandbox',
        'cache-control': 'private, no-store',
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
