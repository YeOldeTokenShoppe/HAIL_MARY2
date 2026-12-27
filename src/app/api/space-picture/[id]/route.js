// app/api/space-picture/[id]/route.js
//
// One public flag or face picture from /space-scene. Waiting ones are "not found".
//   GET    the picture
//   POST   report it (sign-in required)

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getPictures, pictureErrorResponse } from "@/lib/spacePictures";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isId = (id) => /^[0-9a-f]{32}$/.test(id);

export async function POST(_request, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    const { id } = await params;
    if (!isId(id)) return NextResponse.json({ error: "gone" }, { status: 404 });
    await getPictures().report(id, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return pictureErrorResponse(error, "space-picture");
  }
}

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const data = isId(id) ? await getPictures().read(id) : null;
    if (!data) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(Buffer.from(data, "base64"), {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        // Kept by each visitor's browser only, so a taken-down picture doesn't linger.
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error) {
    return pictureErrorResponse(error, "space-picture");
  }
}
