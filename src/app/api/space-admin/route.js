// app/api/space-admin/route.js
//
// Opens and closes the planet on /space-scene, and checks people's pictures.
// Password-gated (ADMIN_PASSWORD), same as the other admin routes. Never returns the
// master secret or any result.
//   { password, action: 'status' | 'open' | 'reveal' | 'reset' }
//   { password, action: 'approve' | 'keep' | 'refuse', id }   refuse also takes down

import { NextResponse } from "next/server";
import { getPictures, pictureErrorResponse } from "@/lib/spacePictures";
import { getPlanet, planetErrorResponse } from "@/lib/spacePlanet";
import { PictureError } from "@/lib/spacePicturesCore.mjs";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (!process.env.ADMIN_PASSWORD || body?.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const planet = getPlanet();
    const pictures = getPictures();
    if (["open", "reveal"].includes(body.action)) await planet[body.action]();
    else if (body.action === "reset") {
      for (const userId of await planet.reset()) await pictures.remove(userId, "flag");
    } else if (["approve", "keep", "refuse"].includes(body.action) && typeof body.id === "string" && /^[0-9a-f]{32}$/.test(body.id)) {
      await pictures[body.action](body.id);
    }
    else if (body.action !== "status") return NextResponse.json({ error: "bad-action" }, { status: 400 });
    return NextResponse.json({ planet: await planet.view(), pictures: await pictures.list() });
  } catch (error) {
    if (error instanceof PictureError) return pictureErrorResponse(error, "space-admin");
    return planetErrorResponse(error, "space-admin");
  }
}
