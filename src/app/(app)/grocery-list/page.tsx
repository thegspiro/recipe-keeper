"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

interface Ingredient {
  amount: string;
  unit: string;
  name: string;
}

interface Recipe {
  id: string;
  title: string;
  servings: number;
  ingredients: Ingredient[];
}

interface GroceryItem {
  name: string;
  details: string;
  checked: boolean;
  recipeSources: string[];
}

function GroceryListContent() {
  const searchParams = useSearchParams();
  const recipeId = searchParams.get("recipeId");
  const mealPlanId = searchParams.get("mealPlanId");

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(recipeId ? [recipeId] : []);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      // Fetch all recipes for picker
      const allRes = await fetch("/api/recipes");
      const allData = await allRes.json();
      setAllRecipes(allData);

      if (mealPlanId) {
        const planRes = await fetch(`/api/meal-plans/${mealPlanId}`);
        const plan = await planRes.json();
        const planRecipeIds = plan.recipes.map((r: { recipeId: string }) => r.recipeId);
        setSelectedIds(planRecipeIds);
      }

      setLoading(false);
    };
    fetchData();
  }, [mealPlanId]);

  useEffect(() => {
    // Build grocery list from selected recipes
    const selected = allRecipes.filter((r) => selectedIds.includes(r.id));
    const itemMap = new Map<string, GroceryItem>();

    for (const recipe of selected) {
      for (const ing of recipe.ingredients) {
        const key = ing.name.toLowerCase().trim();
        if (!key) continue;

        if (itemMap.has(key)) {
          const existing = itemMap.get(key)!;
          if (ing.amount) {
            existing.details += existing.details ? ` + ${ing.amount} ${ing.unit}`.trim() : `${ing.amount} ${ing.unit}`.trim();
          }
          if (!existing.recipeSources.includes(recipe.title)) {
            existing.recipeSources.push(recipe.title);
          }
        } else {
          itemMap.set(key, {
            name: ing.name,
            details: ing.amount ? `${ing.amount} ${ing.unit}`.trim() : "",
            checked: false,
            recipeSources: [recipe.title],
          });
        }
      }
    }

    setGroceryItems(Array.from(itemMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
  }, [selectedIds, allRecipes]);

  const toggleItem = (idx: number) => {
    setGroceryItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, checked: !item.checked } : item))
    );
  };

  const toggleRecipe = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const uncheckedCount = groceryItems.filter((i) => !i.checked).length;
  const checkedCount = groceryItems.filter((i) => i.checked).length;

  if (loading) {
    return <div className="animate-pulse bg-white rounded-xl h-64 border border-gray-200" />;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Grocery List</h1>
          {groceryItems.length > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {uncheckedCount} remaining, {checkedCount} checked
            </p>
          )}
        </div>
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors text-sm"
        >
          {showPicker ? "Done" : "+ Add Recipes"}
        </button>
      </div>

      {/* Recipe picker */}
      {showPicker && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <h3 className="font-medium text-gray-900 mb-3">Select recipes for your grocery list</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {allRecipes.map((recipe) => (
              <label key={recipe.id} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(recipe.id)}
                  onChange={() => toggleRecipe(recipe.id)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span className="text-sm text-gray-700">{recipe.title}</span>
                <span className="text-xs text-gray-400 ml-auto">
                  {recipe.ingredients.length} ingredients
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Grocery items */}
      {selectedIds.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <div className="text-4xl mb-3">&#128722;</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No recipes selected</h2>
          <p className="text-gray-500">Add recipes to generate your grocery list</p>
        </div>
      ) : groceryItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">No ingredients found in selected recipes</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {/* Unchecked items first */}
          {groceryItems
            .filter((i) => !i.checked)
            .map((item) => {
              const idx = groceryItems.indexOf(item);
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleItem(idx)}
                >
                  <input
                    type="checkbox"
                    checked={false}
                    readOnly
                    className="grocery-check mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-gray-900">{item.name}</span>
                      {item.details && (
                        <span className="text-sm text-gray-500">{item.details}</span>
                      )}
                    </div>
                    {item.recipeSources.length > 0 && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {item.recipeSources.join(", ")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

          {/* Checked items */}
          {checkedCount > 0 && (
            <div className="p-3 bg-gray-50">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
                Checked off ({checkedCount})
              </p>
              {groceryItems
                .filter((i) => i.checked)
                .map((item) => {
                  const idx = groceryItems.indexOf(item);
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3 py-1.5 cursor-pointer"
                      onClick={() => toggleItem(idx)}
                    >
                      <input
                        type="checkbox"
                        checked={true}
                        readOnly
                        className="grocery-check mt-0.5"
                      />
                      <span className="text-sm text-gray-400 line-through">{item.name}</span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GroceryListPage() {
  return (
    <Suspense>
      <GroceryListContent />
    </Suspense>
  );
}
