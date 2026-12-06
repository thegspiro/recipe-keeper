import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recipes, recipeCategories, categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await getDb().select().from(recipes).where(eq(recipes.id, id)).limit(1);

  if (result.length === 0) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  const recipeCats = await getDb()
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      color: categories.color,
    })
    .from(recipeCategories)
    .innerJoin(categories, eq(recipeCategories.categoryId, categories.id))
    .where(eq(recipeCategories.recipeId, id));

  return NextResponse.json({
    ...result[0],
    ingredients: JSON.parse(result[0].ingredients),
    instructions: JSON.parse(result[0].instructions),
    categories: recipeCats,
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const updateData: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (body.title !== undefined) updateData.title = body.title;
  if (body.description !== undefined) updateData.description = body.description || null;
  if (body.notes !== undefined) updateData.notes = body.notes || null;
  if (body.ingredients !== undefined) updateData.ingredients = JSON.stringify(body.ingredients);
  if (body.instructions !== undefined) updateData.instructions = JSON.stringify(body.instructions);
  if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl || null;
  if (body.sourceUrl !== undefined) updateData.sourceUrl = body.sourceUrl || null;
  if (body.prepTime !== undefined) updateData.prepTime = body.prepTime || null;
  if (body.cookTime !== undefined) updateData.cookTime = body.cookTime || null;
  if (body.totalTime !== undefined) updateData.totalTime = body.totalTime || null;
  if (body.servings !== undefined) updateData.servings = body.servings || 4;
  if (body.isFavorite !== undefined) updateData.isFavorite = body.isFavorite;

  await getDb().update(recipes).set(updateData).where(eq(recipes.id, id));

  // Update categories if provided
  if (body.categoryIds && Array.isArray(body.categoryIds)) {
    await getDb().delete(recipeCategories).where(eq(recipeCategories.recipeId, id));
    for (const catId of body.categoryIds) {
      await getDb().insert(recipeCategories).values({
        recipeId: id,
        categoryId: catId,
      });
    }
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await getDb().delete(recipes).where(eq(recipes.id, id));
  return NextResponse.json({ success: true });
}
