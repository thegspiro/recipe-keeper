import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { categories, recipeCategories } from "@/lib/db/schema";
import { sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { createCategorySchema } from "@/lib/validation";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const result = await getDb().select().from(categories).orderBy(categories.name);

  const counts = await getDb()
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
  let body;
  try {
    body = createCategorySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid category data" }, { status: 400 });
  }

  const id = uuid();
  const slug = slugify(body.name);

  try {
    await getDb().insert(categories).values({
      id,
      name: body.name,
      slug,
      color: body.color,
    });
  } catch {
    return NextResponse.json({ error: "Category name already exists" }, { status: 409 });
  }

  return NextResponse.json({ id, name: body.name, slug, color: body.color }, { status: 201 });
}
