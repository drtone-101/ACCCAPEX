import { tx, loadState, saveState } from '../../../lib/store.js';
import { currentUser, errorResponse } from '../../../lib/session.js';
import { viewFor, ensureSeeded } from '../../../lib/view.js';
import { runAction, flushFiles, HttpError } from '../../../lib/actions.js';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const len = Number(req.headers.get('content-length') || 0);
    if (len > 4_000_000) throw new HttpError(413, 'ข้อมูลใหญ่เกินไป');
    const body = await req.json().catch(() => null);
    if (!body || typeof body.type !== 'string') throw new HttpError(400, 'bad request');
    const out = await tx(async (c) => {
      await ensureSeeded(c); // first run: role table + sample data, so the first login gets a role
      const u = await currentUser(c);
      const S = await loadState(c);
      const result = await runAction(c, S, u, body.type, body.payload || {});
      if (!result?.reset) {
        await saveState(c, S);
        await flushFiles(c, S, u);
      }
      return { result, state: viewFor(await loadState(c), u) };
    });
    return Response.json(out, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
