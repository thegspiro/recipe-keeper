import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { categories, recipeCategories } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const result = await db.select().from(categories).orderBy(categories.name);

  // Count recipes per category
  const counts = await db
    .select({
      categoryId: recipeCategories.categoryId,
      count: sql<number>`count(*)`.as("count"),
    })
    .from(recipeCategories)
    .groupBy(recipeCategories.categoryId);

  const countMap = new Map(counts.map((c) => [c.categoryId, c.count]));

  const enriched = result.map((cat) => ({
    ...cat,
    recipeCount: countMap.get(cat.id) || 0,
  }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const id = uuid();
  const slug = slugify(body.name);

  await db.insert(categories).values({
    id,
    name: body.name,
    slug,
    color: body.color || "#6366f1",
  });

  return NextResponse.json({ id, name: body.name, slug, color: body.color || "#6366f1" }, { status: 201 });
}
