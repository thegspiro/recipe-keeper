import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { updateCategorySchema } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let body;
  try {
    body = updateCategorySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid category data" }, { status: 400 });
  }

  const updateData: Record<string, string> = {};
  if (body.name) updateData.name = body.name;
  if (body.color) updateData.color = body.color;

  await getDb().update(categories).set(updateData).where(eq(categories.id, id));
  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await getDb().delete(categories).where(eq(categories.id, id));
  return NextResponse.json({ success: true });
}
