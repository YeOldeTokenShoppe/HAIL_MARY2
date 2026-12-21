// app/api/statues/route.js
//
// Public list of the patron-saint statues: which are open, which are
// reserved, and the approved name + dedication on the claimed ones.
// Read by the fountain scene (and, later, the mission interior).

import { NextResponse } from 'next/server';
import { listStatues } from '@/lib/statuePatronage';
import { STATUE_PRICE_USD, STATUE_CATALOG } from '@/lib/statues';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const statues = await listStatues();
    return NextResponse.json(
      { priceUsd: STATUE_PRICE_USD, statues, catalog: STATUE_CATALOG },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('[statues] error:', error);
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
