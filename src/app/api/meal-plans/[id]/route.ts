import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mealPlans, mealPlanRecipes, recipes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { addRecipeToMealPlanSchema, updateMealPlanSchema } from "@/lib/validation";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const plan = await getDb().select().from(mealPlans).where(eq(mealPlans.id, id)).limit(1);

  if (plan.length === 0) {
    return NextResponse.json({ error: "Meal plan not found" }, { status: 404 });
  }

  const planRecipes = await getDb()
    .select({
      id: mealPlanRecipes.id,
      recipeId: mealPlanRecipes.recipeId,
      servingsOverride: mealPlanRecipes.servingsOverride,
      recipeTitle: recipes.title,
      recipeServings: recipes.servings,
      recipeIngredients: recipes.ingredients,
      recipeImageUrl: recipes.imageUrl,
    })
    .from(mealPlanRecipes)
    .innerJoin(recipes, eq(mealPlanRecipes.recipeId, recipes.id))
    .where(eq(mealPlanRecipes.mealPlanId, id));

  return NextResponse.json({
    ...plan[0],
    recipes: planRecipes.map((r) => ({
      ...r,
      recipeIngredients: JSON.parse(r.recipeIngredients),
    })),
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await getDb().delete(mealPlans).where(eq(mealPlans.id, id));
  return NextResponse.json({ success: true });
}

// Add recipe to meal plan
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let body;
  try {
    body = addRecipeToMealPlanSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const entryId = uuid();
  await getDb().insert(mealPlanRecipes).values({
    id: entryId,
    mealPlanId: id,
    recipeId: body.recipeId,
    servingsOverride: body.servingsOverride ?? null,
  });

  return NextResponse.json({ id: entryId }, { status: 201 });
}

// Update meal plan (name, or remove/update a recipe entry)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let body;
  try {
    body = updateMealPlanSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  if (body.name) {
    await getDb().update(mealPlans).set({ name: body.name }).where(eq(mealPlans.id, id));
  }

  if (body.removeRecipeEntryId) {
    await getDb()
      .delete(mealPlanRecipes)
      .where(eq(mealPlanRecipes.id, body.removeRecipeEntryId));
  }

  if (body.updateRecipeEntryId && body.servingsOverride !== undefined) {
    await getDb()
      .update(mealPlanRecipes)
      .set({ servingsOverride: body.servingsOverride })
      .where(eq(mealPlanRecipes.id, body.updateRecipeEntryId));
  }

  return NextResponse.json({ success: true });
}
