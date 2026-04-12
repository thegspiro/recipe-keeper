import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recipes, recipeCategories, categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await db.select().from(recipes).where(eq(recipes.id, id)).limit(1);

  if (result.length === 0) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  const recipeCats = await db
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

  await db
    .update(recipes)
    .set({
      title: body.title,
      description: body.description || null,
      ingredients: JSON.stringify(body.ingredients || []),
      instructions: JSON.stringify(body.instructions || []),
      imageUrl: body.imageUrl || null,
      sourceUrl: body.sourceUrl || null,
      prepTime: body.prepTime || null,
      cookTime: body.cookTime || null,
      totalTime: body.totalTime || null,
      servings: body.servings || 4,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(recipes.id, id));

  // Update categories
  if (body.categoryIds && Array.isArray(body.categoryIds)) {
    await db.delete(recipeCategories).where(eq(recipeCategories.recipeId, id));
    for (const catId of body.categoryIds) {
      await db.insert(recipeCategories).values({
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
  await db.delete(recipes).where(eq(recipes.id, id));
  return NextResponse.json({ success: true });
}
