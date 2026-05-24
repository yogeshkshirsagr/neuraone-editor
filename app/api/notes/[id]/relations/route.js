import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;

    const outgoing = await prisma.memoryRelation.findMany({
      where: { fromMemoryId: id },
      include: { toMemory: true },
    });

    const incoming = await prisma.memoryRelation.findMany({
      where: { toMemoryId: id },
      include: { fromMemory: true },
    });

    return NextResponse.json({ outgoing, incoming });
  } catch (error) {
    console.error("RELATIONS API ERROR:", error);
    return NextResponse.json({ error: "Failed to fetch relations" }, { status: 500 });
  }
}
