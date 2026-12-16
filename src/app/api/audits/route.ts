import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

/** Defense log: audits other players carried out on this company. */
export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("target");
  if (!target) return NextResponse.json({ error: "target required" }, { status: 400 });
  try {
    const rows = await prisma.audit.findMany({
      where: { targetId: target },
      include: { auditor: { select: { name: true, logo: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({
      audits: rows.map((r) => ({
        id: r.id, auditorName: r.auditor.name, auditorLogo: r.auditor.logo, round: r.round, stars: r.stars,
        findings: JSON.parse(r.findings), createdAt: r.createdAt,
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ audits: [], error: "Database unavailable" });
  }
}
