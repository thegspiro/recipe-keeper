"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface MealPlanRecipe {
  id: string;
  recipeId: string;
  recipeTitle: string;
  recipeServings: number;
  servingsOverride: number | null;
  recipeImageUrl?: string;
}

interface MealPlan {
  id: string;
  name: string;
  createdAt: string;
  recipes: MealPlanRecipe[];
}

interface AvailableRecipe {
  id: string;
  title: string;
  imageUrl?: string;
}

export default function MealPlansPage() {
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [allRecipes, setAllRecipes] = useState<AvailableRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPlanName, setNewPlanName] = useState("");
  const [addingRecipeTo, setAddingRecipeTo] = useState<string | null>(null);

  const fetchPlans = async () => {
    const res = await fetch("/api/meal-plans");
    setPlans(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchPlans();
    fetch("/api/recipes")
      .then((r) => r.json())
      .then(setAllRecipes);
  }, []);

  const createPlan = async () => {
    if (!newPlanName.trim()) return;
    await fetch("/api/meal-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newPlanName }),
    });
    setNewPlanName("");
    fetchPlans();
  };

  const deletePlan = async (id: string) => {
    if (!confirm("Delete this meal plan?")) return;
    await fetch(`/api/meal-plans/${id}`, { method: "DELETE" });
    fetchPlans();
  };

  const addRecipeToPlan = async (planId: string, recipeId: string) => {
    await fetch(`/api/meal-plans/${planId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId }),
    });
    setAddingRecipeTo(null);
    fetchPlans();
  };

  const removeRecipeFromPlan = async (planId: string, entryId: string) => {
    await fetch(`/api/meal-plans/${planId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeRecipeEntryId: entryId }),
    });
    fetchPlans();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Meal Plans</h1>

      {/* Create new plan */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 max-w-lg">
        <h2 className="font-semibold text-gray-900 mb-3">New Meal Plan</h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="e.g., This Week's Meals"
            value={newPlanName}
            onChange={(e) => setNewPlanName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createPlan()}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            onClick={createPlan}
            disabled={!newPlanName.trim()}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            Create
          </button>
        </div>
      </div>

      {/* Plans list */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-xl h-40 border border-gray-200 animate-pulse" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <div className="text-4xl mb-3">&#128197;</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No meal plans yet</h2>
          <p className="text-gray-500">Create a meal plan to organize your weekly cooking</p>
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900 text-lg">{plan.name}</h3>
                <div className="flex gap-2">
                  <Link
                    href={`/grocery-list?mealPlanId=${plan.id}`}
                    className="text-sm px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
                  >
                    Grocery List
                  </Link>
                  <button
                    onClick={() => deletePlan(plan.id)}
                    className="text-sm text-gray-400 hover:text-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Recipes in plan */}
              {plan.recipes.length === 0 ? (
                <p className="text-sm text-gray-400">No recipes added yet</p>
              ) : (
                <div className="space-y-2 mb-4">
                  {plan.recipes.map((pr) => (
                    <div key={pr.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                      {pr.recipeImageUrl ? (
                        <img src={pr.recipeImageUrl} alt="" className="w-10 h-10 rounded object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-emerald-100 flex items-center justify-center text-sm">&#127869;</div>
                      )}
                      <Link href={`/recipes/${pr.recipeId}`} className="flex-1 text-sm font-medium text-gray-700 hover:text-emerald-700">
                        {pr.recipeTitle}
                      </Link>
                      <button
                        onClick={() => removeRecipeFromPlan(plan.id, pr.id)}
                        className="text-gray-400 hover:text-red-500 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add recipe to plan */}
              {addingRecipeTo === plan.id ? (
                <div className="border border-gray-200 rounded-lg p-3 mt-3">
                  <p className="text-sm font-medium text-gray-700 mb-2">Add a recipe:</p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {allRecipes.map((recipe) => (
                      <button
                        key={recipe.id}
                        onClick={() => addRecipeToPlan(plan.id, recipe.id)}
                        className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-emerald-50 rounded"
                      >
                        {recipe.title}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setAddingRecipeTo(null)}
                    className="mt-2 text-sm text-gray-400 hover:text-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAddingRecipeTo(plan.id)}
                  className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                >
                  + Add Recipe
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
