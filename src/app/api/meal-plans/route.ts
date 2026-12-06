import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mealPlans, mealPlanRecipes, recipes } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { createMealPlanSchema } from "@/lib/validation";

export async function GET() {
  const plans = await getDb().select().from(mealPlans).orderBy(desc(mealPlans.createdAt));

  const enriched = await Promise.all(
    plans.map(async (plan) => {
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
        .where(eq(mealPlanRecipes.mealPlanId, plan.id));

      return {
        ...plan,
        recipes: planRecipes.map((r) => ({
          ...r,
          recipeIngredients: JSON.parse(r.recipeIngredients),
        })),
      };
    })
  );

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  let body;
  try {
    body = createMealPlanSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid meal plan data" }, { status: 400 });
  }

  const id = uuid();
  await getDb().insert(mealPlans).values({ id, name: body.name });
  return NextResponse.json({ id, name: body.name }, { status: 201 });
}
