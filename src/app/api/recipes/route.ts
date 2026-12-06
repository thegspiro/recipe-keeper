import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recipes, recipeCategories, categories } from "@/lib/db/schema";
import { eq, like, desc, sql, and } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { createRecipeSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const categorySlug = searchParams.get("category");
  const favoritesOnly = searchParams.get("favorites") === "1";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));
  const offset = (page - 1) * limit;

  // Build conditions
  const conditions = [];
  if (search) {
    conditions.push(like(recipes.title, `%${search}%`));
  }
  if (favoritesOnly) {
    conditions.push(eq(recipes.isFavorite, 1));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const countResult = await getDb()
    .select({ count: sql<number>`count(*)` })
    .from(recipes)
    .where(whereClause);
  const total = countResult[0].count;

  // Get paginated results
  let results = await getDb()
    .select()
    .from(recipes)
    .where(whereClause)
    .orderBy(desc(recipes.createdAt))
    .limit(limit)
    .offset(offset);

  // Filter by category if specified
  if (categorySlug) {
    const cat = await getDb().select().from(categories).where(eq(categories.slug, categorySlug)).limit(1);
    if (cat.length > 0) {
      const recipeCatLinks = await getDb()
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
  const resultIds = results.map((r) => r.id);
  const allRecipeCats = resultIds.length > 0
    ? await getDb()
        .select({
          recipeId: recipeCategories.recipeId,
          categoryId: recipeCategories.categoryId,
          categoryName: categories.name,
          categorySlug: categories.slug,
          categoryColor: categories.color,
        })
        .from(recipeCategories)
        .innerJoin(categories, eq(recipeCategories.categoryId, categories.id))
    : [];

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

  return NextResponse.json({
    data: enriched,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
}

export async function POST(request: NextRequest) {
  let body;
  try {
    body = createRecipeSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid recipe data" }, { status: 400 });
  }

  const id = uuid();

  const newRecipe = {
    id,
    title: body.title,
    description: body.description || null,
    notes: body.notes || null,
    ingredients: JSON.stringify(body.ingredients),
    instructions: JSON.stringify(body.instructions),
    imageUrl: body.imageUrl || null,
    sourceUrl: body.sourceUrl || null,
    sourceType: body.sourceType,
    prepTime: body.prepTime ?? null,
    cookTime: body.cookTime ?? null,
    totalTime: body.totalTime ?? null,
    servings: body.servings,
    isFavorite: body.isFavorite,
    shareId: null,
  };

  await getDb().insert(recipes).values(newRecipe);

  // Handle categories
  for (const catId of body.categoryIds) {
    await getDb().insert(recipeCategories).values({
      recipeId: id,
      categoryId: catId,
    });
  }

  return NextResponse.json({ ...newRecipe }, { status: 201 });
}
