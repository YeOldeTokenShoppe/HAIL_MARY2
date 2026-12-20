// ONLINE PLAY (2026-12-17): the one door the Playtest 3 table knocks on. POST { op, ... }; see src/lib/pt3Server.js.
//   create { name, starter? }                 open a room (you are seat 0); the room code is the invite
//   sit    { room, name?, starter?, ready? }  sit down, or change your name, Trader or Ready before the deal
//   look   { room, since?, resume? }          where the room stands, and your frames once it is dealt
//   move   { room, v, n }                     one answer; `n` is how many answers the table believes have been given
//   claim  { room }                           the waiting player asks the server to act on a rival who has run out of time, or gone
//   rematch { room }                          after a game: a new room for the same two players, back at the choosing screen
// Ranked play, under a Clerk account (the session cookie):
//   me                                        whether you are signed in, and your name and rating
//   name   { name }                           pick the name you show (once; nobody else's)
//   queue  { action: "join" | "leave" }       wait for a ranked game; called every couple of seconds, it answers with `room` once paired
//   board                                     the leaderboard
//   feedback { text, contact?, context? }     a beta tester's report, kept in pt3Feedback (2026-12-17)
//   owned                                     what the caller's account owns (2026-12-19): ids from the catalog in pt3-owned.js; a guest owns the free items
//   devgrant { item, undo? }                  off production only: give your own account an item, or take it back
// A first call is answered with `guest`: a signed id for the table to keep and send back as the x-pt3-guest header.
import { NextResponse } from "next/server";
import { whoIs, createRoom, sit, look, move, claim, rematch, me, setName, queue, board, feedback, devClean, devVoid, owned, devGrant, BUILD, storeInUse } from "@/lib/pt3Server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req) {
  let who = null;
  try {
    const body = await req.json().catch(() => ({})); who = await whoIs(req);
    const { op, room } = body; let out;
    if (op === "create") out = { room: await createRoom(who, body) };
    else if (op === "sit") out = { room: await sit(who, room, body) };
    else if (op === "look") out = await look(who, room, body);
    else if (op === "move") out = await move(who, room, body);
    else if (op === "claim") out = await claim(who, room);
    else if (op === "rematch") out = { room: await rematch(who, room) };
    else if (op === "me") out = await me(who);
    else if (op === "name") out = { profile: await setName(who, body.name) };
    else if (op === "queue") out = await queue(who, body.action, body.limits);
    else if (op === "devclean") out = await devClean();
    else if (op === "devvoid") out = await devVoid(room);
    else if (op === "board") out = await board(who);
    else if (op === "feedback") out = await feedback(who, body);
    else if (op === "owned") out = await owned(who);
    else if (op === "devgrant") out = await devGrant(who, body);
    else return NextResponse.json({ error: "unknown op" }, { status: 400 });
    return NextResponse.json({ ...out, build: BUILD, ...(who.token ? { guest: who.token } : {}), ...(process.env.NODE_ENV !== "production" ? { store: storeInUse() } : {}) });
  } catch (e) {
    if (!e.status) console.error("[pt3]", e);
    return NextResponse.json({ error: e.status ? e.message : "the table could not be reached", ...(!e.status && process.env.NODE_ENV !== "production" ? { detail: String(e && e.stack || e).slice(0, 1200) } : {}), ...(who && who.token ? { guest: who.token } : {}) }, { status: e.status || 500 });
  }
}
