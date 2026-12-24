// app/api/space-planet/route.js
//
// GET: what everyone sees on /space-scene: claimed plots, finds so far and public
// surveys. No account details and no unsurveyed results. The page asks every few
// seconds, so one answer is shared between visitors for a moment.

import { NextResponse } from "next/server";
import { getPlanet, planetErrorResponse } from "@/lib/spacePlanet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHARE_MS = 1500;
let shared = { at: 0, view: null };

export async function GET() {
  try {
    if (Date.now() - shared.at > SHARE_MS) {
      shared = { at: Date.now(), view: getPlanet().view() };
    }
    return NextResponse.json(await shared.view, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    shared = { at: 0, view: null };
    return planetErrorResponse(error, "space-planet");
  }
}
