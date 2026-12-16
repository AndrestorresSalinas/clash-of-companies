import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { saveGame, validateState } from "@/lib/persistence";

/** Load a saved game by id. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  try {
    const company = await prisma.company.findUnique({ where: { id } });
    if (!company) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ state: JSON.parse(company.stateJson) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}

/** Persist the player's game (called after every action that changes state). */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const v = validateState((body as { state?: unknown })?.state);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 422 });
  try {
    await saveGame(v.state);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}

/** Delete a game (used by "start over"). */
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  try {
    await prisma.user.deleteMany({ where: { id: `u_${id}` } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}
