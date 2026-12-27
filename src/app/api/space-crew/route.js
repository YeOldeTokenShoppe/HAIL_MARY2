// app/api/space-crew/route.js
//
// Who is on a spacewalk on /space-scene.
//   GET                                   → { crew: [{ id, plot, suit, trim, emote, face, place }] }
//   POST { plot, suit, trim, emote?, to?, place? }  still out here (sign-in required) → { id }
//   POST { leave: true }                  back inside

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { PLANET } from "@/lib/spacePlanet";
import { getPictures } from "@/lib/spacePictures";
import { createCrew } from "@/lib/spaceCrewCore.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const publicId = (userId) =>
  createHash("sha256").update(`space-crew:${userId}`).digest("hex").slice(0, 16);
const getCrew = () => createCrew({ db: getAdminDb(), planetId: PLANET.planetId, publicId });

// Everyone asks every few seconds, so one answer is shared for a moment.
const SHARE_MS = 1500;
let shared = { at: 0, crew: null };

export async function GET() {
  try {
    if (Date.now() - shared.at > SHARE_MS) shared = { at: Date.now(), crew: getCrew().list() };
    return NextResponse.json({ crew: await shared.crew }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    shared = { at: 0, crew: null };
    console.error("[space-crew]", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    if (body.leave === true) await getCrew().leave(userId);
    else if (!(await getCrew().update(userId, body, await getPictures().faceOf(userId)))) {
      return NextResponse.json({ error: "bad-update" }, { status: 400 });
    }
    return NextResponse.json({ id: publicId(userId) });
  } catch (error) {
    console.error("[space-crew]", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
