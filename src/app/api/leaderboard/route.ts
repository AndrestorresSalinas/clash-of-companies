import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import type { LeaderboardEntry } from "@/engine/game";

/** Real player companies stored in the database (demo competitors are added client-side by the engine). */
export async function GET(request: NextRequest) {
  const limit = Math.min(100, Number(request.nextUrl.searchParams.get("limit") ?? 50) || 50);
  try {
    const companies = await prisma.company.findMany({
      where: { rounds: { some: {} } },
      include: { owner: true },
      orderBy: { overallScore: "desc" },
      take: limit,
    });
    const entries: LeaderboardEntry[] = companies.map((c) => ({
      id: c.id,
      name: c.name,
      university: c.owner.university,
      squad: c.owner.squad,
      industry: c.industry,
      logo: c.logo,
      financialScore: c.financialScore,
      esgScore: c.esgScore,
      overallScore: c.overallScore,
      simulated: false,
      isPlayer: false,
      round: c.round,
      esgSub: (() => {
        try {
          return JSON.parse(c.stateJson).history?.at(-1)?.esgSub;
        } catch {
          return undefined;
        }
      })(),
    }));
    return NextResponse.json({ entries });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ entries: [], error: "Database unavailable" }, { status: 200 });
  }
}
