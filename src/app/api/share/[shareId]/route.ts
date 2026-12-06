import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recipes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await params;
  const result = await getDb()
    .select()
    .from(recipes)
    .where(eq(recipes.shareId, shareId))
    .limit(1);

  if (result.length === 0) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  // Return only safe fields for public sharing
  const recipe = result[0];
  return NextResponse.json({
    title: recipe.title,
    description: recipe.description,
    ingredients: JSON.parse(recipe.ingredients),
    instructions: JSON.parse(recipe.instructions),
    imageUrl: recipe.imageUrl,
    sourceUrl: recipe.sourceUrl,
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    totalTime: recipe.totalTime,
    servings: recipe.servings,
  });
}
