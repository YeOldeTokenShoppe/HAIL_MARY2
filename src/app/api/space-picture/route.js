// app/api/space-picture/route.js
//
// The signed-in person's own flag and face pictures on /space-scene. ?kind=flag|face
//   GET                    → { mine: { flag, face } }, each { url, status } or null
//   POST ?kind  (a JPEG, PNG or WebP as the body)   puts it up, or sends it to be checked
//   DELETE ?kind           removes it everywhere
// Everyone else gets public pictures from /api/space-picture/{id}.

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getPictures, pictureErrorResponse } from "@/lib/spacePictures";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 500_000; // The page sends far less.

async function answer(run) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    return NextResponse.json({ mine: await run(getPictures(), userId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return pictureErrorResponse(error, "space-picture");
  }
}

const kindIn = (request) => new URL(request.url).searchParams.get("kind");

export const GET = () => answer((pictures, userId) => pictures.mine(userId));

export async function POST(request) {
  // Checked before reading, so a huge upload is turned away unread.
  const size = Number(request.headers.get("content-length"));
  if (!(size > 0 && size <= MAX_BYTES)) return NextResponse.json({ error: "too-big" }, { status: 413 });
  return answer(async (pictures, userId) =>
    pictures.save(userId, kindIn(request), Buffer.from(await request.arrayBuffer())),
  );
}

export const DELETE = (request) => answer((pictures, userId) => pictures.remove(userId, kindIn(request)));
