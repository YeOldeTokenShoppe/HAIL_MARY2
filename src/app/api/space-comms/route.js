// app/api/space-comms/route.js
//
// Radio to mission control on /space-scene. Sign-in required, with a daily limit.
//   GET                          → { left }  messages left today
//   POST { crew, messages }      → { reply, left }
//        crew: 'gr80' | 'connor'
//        messages: [{ role: 'user' | 'assistant', content }], ending with the user's
//
// Conversations aren't stored; only the number of messages is.

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { getPlanet } from "@/lib/spacePlanet";
import {
  cleanTurns, createAllowance, isCrew, missionStatus, systemPrompt,
} from "@/lib/spaceCommsCore.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowance = () => createAllowance({ db: getAdminDb() });

async function ask(system, messages) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.SPACE_COMMS_MODEL || "claude-haiku-4-5",
      max_tokens: 250,
      system,
      messages,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`anthropic ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const data = await response.json();
  const text = data.content?.find((block) => block.type === "text")?.text?.trim();
  if (!text) throw new Error("empty reply");
  return text.slice(0, 600);
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    return NextResponse.json({ left: await allowance().left(userId) });
  } catch (error) {
    console.error("[space-comms]", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function POST(request) {
  let spent = null;
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const messages = cleanTurns(body?.messages);
    if (!isCrew(body?.crew) || !messages) return NextResponse.json({ error: "bad-message" }, { status: 400 });
    if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "offline" }, { status: 503 });

    const left = await allowance().take(userId);
    if (left === null) return NextResponse.json({ error: "limit", left: 0 }, { status: 429 });
    spent = userId;

    const planet = getPlanet();
    const view = await planet.view();
    const mine = view.open ? await planet.mineFor(userId) : null;
    const reply = await ask(systemPrompt(body.crew, missionStatus({ view, mine })), messages);
    return NextResponse.json({ reply, left });
  } catch (error) {
    console.error("[space-comms]", error);
    if (spent) await allowance().giveBack(spent).catch(() => {});
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
