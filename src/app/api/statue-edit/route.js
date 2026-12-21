// app/api/statue-edit/route.js
//
// A patron asks to change the name or dedication on their own statue.
// Nothing changes in public here: the request waits for review (see
// submitEdit in lib/statuePatronage.js).

import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { submitEdit } from '@/lib/statuePatronage';

export async function POST(request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'sign-in-required' }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const result = await submitEdit(userId, body?.slotId, {
      patronName: body?.patronName,
      dedication: body?.dedication,
      // undefined = leave the statue as it is; null = back to the original
      ...(body && 'design' in body ? { design: body.design } : {}),
    });
    if (!result.ok) {
      const message = result.reason === 'name-required'
        ? 'Add the name to put on the statue.'
        : 'This statue is not yours to edit.';
      return NextResponse.json({ error: result.reason, message }, { status: result.reason === 'name-required' ? 400 : 403 });
    }
    return NextResponse.json({ success: true, review: result.review, designChanged: !!result.designChanged });
  } catch (error) {
    console.error('[statue-edit] error:', error);
    return NextResponse.json({ error: 'failed', message: 'Could not save that right now.' }, { status: 500 });
  }
}
