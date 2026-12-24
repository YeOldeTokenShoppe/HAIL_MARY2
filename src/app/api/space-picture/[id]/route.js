// app/api/space-picture/[id]/route.js
//
// One approved flag or face picture from /space-scene. Waiting ones are "not found".

import { getPictures, pictureErrorResponse } from "@/lib/spacePictures";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const data = /^[0-9a-f]{32}$/.test(id) ? await getPictures().read(id) : null;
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
