import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const memoryItems = await prisma.memoryItem.findMany({
      select: { id: true, title: true, type: true },
    });

    const relations = await prisma.memoryRelation.findMany({
      select: { fromMemoryId: true, toMemoryId: true },
    });

    const nodes = memoryItems.map((item) => ({
      id: item.id,
      name: item.title || "Untitled",
      type: item.type || "note",
    }));

    const links = relations.map((rel) => ({
      source: rel.fromMemoryId,
      target: rel.toMemoryId,
    }));

    return NextResponse.json({ nodes, links });
  } catch (error) {
    console.error("GRAPH API ERROR:", error);
    return NextResponse.json({ error: "Failed to load graph" }, { status: 500 });
  }
}
