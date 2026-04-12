import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recipes, recipeCategories, categories } from "@/lib/db/schema";
import { eq, like, desc, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const categorySlug = searchParams.get("category");

  let query = db.select().from(recipes);

  if (search) {
    query = query.where(like(recipes.title, `%${search}%`)) as typeof query;
  }

  let results = await query.orderBy(desc(recipes.createdAt));

  // Filter by category if specified
  if (categorySlug) {
    const cat = await db.select().from(categories).where(eq(categories.slug, categorySlug)).limit(1);
    if (cat.length > 0) {
      const recipeCatLinks = await db
        .select({ recipeId: recipeCategories.recipeId })
        .from(recipeCategories)
        .where(eq(recipeCategories.categoryId, cat[0].id));
      const recipeIds = new Set(recipeCatLinks.map((rc) => rc.recipeId));
      results = results.filter((r) => recipeIds.has(r.id));
    } else {
      results = [];
    }
  }

  // Attach categories to each recipe
  const allRecipeCats = await db
    .select({
      recipeId: recipeCategories.recipeId,
      categoryId: recipeCategories.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryColor: categories.color,
    })
    .from(recipeCategories)
    .innerJoin(categories, eq(recipeCategories.categoryId, categories.id));

  const catMap = new Map<string, { id: string; name: string; slug: string; color: string }[]>();
  for (const rc of allRecipeCats) {
    if (!catMap.has(rc.recipeId)) catMap.set(rc.recipeId, []);
    catMap.get(rc.recipeId)!.push({
      id: rc.categoryId,
      name: rc.categoryName,
      slug: rc.categorySlug,
      color: rc.categoryColor,
    });
  }

  const enriched = results.map((r) => ({
    ...r,
    ingredients: JSON.parse(r.ingredients),
    instructions: JSON.parse(r.instructions),
    categories: catMap.get(r.id) || [],
  }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const id = uuid();

  const newRecipe = {
    id,
    title: body.title,
    description: body.description || null,
    ingredients: JSON.stringify(body.ingredients || []),
    instructions: JSON.stringify(body.instructions || []),
    imageUrl: body.imageUrl || null,
    sourceUrl: body.sourceUrl || null,
    sourceType: body.sourceType || "manual",
    prepTime: body.prepTime || null,
    cookTime: body.cookTime || null,
    totalTime: body.totalTime || null,
    servings: body.servings || 4,
    shareId: null,
  };

  await db.insert(recipes).values(newRecipe);

  // Handle categories
  if (body.categoryIds && Array.isArray(body.categoryIds)) {
    for (const catId of body.categoryIds) {
      await db.insert(recipeCategories).values({
        recipeId: id,
        categoryId: catId,
      });
    }
  }

  return NextResponse.json({ ...newRecipe }, { status: 201 });
}
