// app/api/space-claim/route.js
//
// The signed-in person's own plot on /space-scene.
//   GET                                 their claim, or null
//   POST { action: 'claim', plot }      claim a free plot (one per person)
//   POST { action: 'survey' }           they've seen their result: count it as found
//   POST { action: 'disclose' }         make the result public, for good
//   POST { action: 'collect' }          ask for the payout (recorded, not paid)

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getPlanet, planetErrorResponse } from "@/lib/spacePlanet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function answer(run) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "sign-in-required" }, { status: 401 });
    return NextResponse.json({ mine: await run(getPlanet(), userId) });
  } catch (error) {
    return planetErrorResponse(error, "space-claim");
  }
}

export const GET = () => answer((planet, userId) => planet.mineFor(userId));

export async function POST(request) {
  const { action, plot } = await request.json().catch(() => ({}));
  const run = {
    claim: (planet, userId) => planet.claim(userId, plot),
    survey: (planet, userId) => planet.survey(userId),
    disclose: (planet, userId) => planet.disclose(userId),
    collect: (planet, userId) => planet.collect(userId),
  };
  if (!Object.hasOwn(run, action ?? "")) return NextResponse.json({ error: "bad-action" }, { status: 400 });
  return answer(run[action]);
}
