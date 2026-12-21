import { tx, loadState } from '../../../lib/store.js';
import { currentUser, errorResponse } from '../../../lib/session.js';
import { viewFor, ensureSeeded } from '../../../lib/view.js';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const out = await tx(async (c) => {
      const u = await currentUser(c);
      await ensureSeeded(c);
      return viewFor(await loadState(c), u);
    });
    return Response.json(out, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
