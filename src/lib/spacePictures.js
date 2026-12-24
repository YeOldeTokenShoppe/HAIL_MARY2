// Flag and face pictures for /space-scene, wired to Firestore. Server only.

import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { PLANET } from "@/lib/spacePlanet";
import { PictureError, createPictures } from "@/lib/spacePicturesCore.mjs";

const FORMATS = ["jpeg", "png", "webp"];

// Redrawn from scratch, so only pixels survive: no hidden location or camera details,
// and nothing that isn't really a picture.
async function shrink(bytes, { width, height }) {
  const picture = sharp(bytes, { limitInputPixels: 4_000_000 });
  if (!FORMATS.includes((await picture.metadata()).format)) throw new Error("not a picture");
  const small = await picture.rotate().resize(width, height, { fit: "cover" }).webp({ quality: 84 }).toBuffer();
  return small.toString("base64");
}

export const getPictures = () =>
  createPictures({
    db: getAdminDb(), planetId: PLANET.planetId, shrink, randomId: () => randomBytes(16).toString("hex"),
  });

const STATUS = { gone: 404, "too-many": 429 };

export function pictureErrorResponse(error, where) {
  if (error instanceof PictureError) {
    return NextResponse.json({ error: error.code }, { status: STATUS[error.code] ?? 400 });
  }
  console.error(`[${where}]`, error);
  return NextResponse.json({ error: "failed" }, { status: 500 });
}
