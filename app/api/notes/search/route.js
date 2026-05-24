import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");
    const workspaceId = searchParams.get("workspaceId");

    if (!query?.trim()) return NextResponse.json([]);

    const memoryItems = await prisma.memoryItem.findMany({
      where: {
        ...(workspaceId ? { workspaceId } : {}),
        title: { contains: query, mode: "insensitive" },
      },
      select: { id: true, title: true },
      take: 8,
    });

    return NextResponse.json(memoryItems);
  } catch (err) {
    console.error(err);
    return NextResponse.json([], { status: 500 });
  }
}
