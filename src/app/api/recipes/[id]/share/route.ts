import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recipes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await getDb().select().from(recipes).where(eq(recipes.id, id)).limit(1);

  if (result.length === 0) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  let shareId = result[0].shareId;
  if (!shareId) {
    shareId = uuid().slice(0, 8);
    await getDb().update(recipes).set({ shareId }).where(eq(recipes.id, id));
  }

  return NextResponse.json({ shareId });
}

// Remove sharing
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await getDb().update(recipes).set({ shareId: null }).where(eq(recipes.id, id));
  return NextResponse.json({ success: true });
}
