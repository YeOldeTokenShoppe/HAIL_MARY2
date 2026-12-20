// app/api/statue-admin/route.js
//
// Review queue for patron-saint names. Password-gated (ADMIN_PASSWORD),
// same as the other admin routes.
//
//   { password, action: 'list' }
//   { password, action: 'approve', id, patronName?, dedication? }
//       publishes the (optionally edited) name on the statue
//   { password, action: 'decline-edit', id }
//       drops a patron's requested change; the approved text stays
//   { password, action: 'reject', id }
//       frees the statue. Does NOT refund or cancel: do both in Stripe.
//   { password, action: 'end', id }
//       same as reject, for an approved patronage that has ended.

import { NextResponse } from 'next/server';
import {
  listPatronages,
  approvePatronage,
  endPatronage,
  declineEdit,
} from '@/lib/statuePatronage';
import { getStatueSlot } from '@/lib/statues';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (!process.env.ADMIN_PASSWORD || body?.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const id = typeof body.id === 'string' ? body.id : null;

    if (body.action === 'approve' && id) {
      const result = await approvePatronage(id, {
        ...(typeof body.patronName === 'string' ? { patronName: body.patronName } : {}),
        ...(typeof body.dedication === 'string' ? { dedication: body.dedication } : {}),
      });
      if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 400 });
    } else if ((body.action === 'reject' || body.action === 'end') && id) {
      const result = await endPatronage(id, body.action === 'end' ? 'ended' : 'rejected');
      if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 400 });
    } else if (body.action === 'decline-edit' && id) {
      const result = await declineEdit(id);
      if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 400 });
    } else if (body.action !== 'list') {
      return NextResponse.json({ error: 'bad-action' }, { status: 400 });
    }

    const patronages = (await listPatronages()).map((p) => ({
      ...p,
      label: getStatueSlot(p.slotId)?.label || p.slotId,
    }));
    return NextResponse.json({ ok: true, patronages });
  } catch (error) {
    console.error('[statue-admin] error:', error);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
