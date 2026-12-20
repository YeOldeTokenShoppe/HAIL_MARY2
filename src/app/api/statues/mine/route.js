// app/api/statues/mine/route.js
//
// The signed-in user's own statues (approved or awaiting review), with
// what each says and any change they have asked for. Signed out: an
// empty list. Lets the scene offer "Manage your statue" on the right one.

import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { listMine } from '@/lib/statuePatronage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { userId } = await auth();
    const statues = userId ? await listMine(userId) : [];
    return NextResponse.json({ statues }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[statues/mine] error:', error);
    return NextResponse.json({ statues: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
