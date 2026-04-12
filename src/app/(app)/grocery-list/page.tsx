"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { combineIngredients, formatAmount, displayUnit, type GroceryItem } from "@/lib/grocery-utils";
import { ErrorMessage } from "@/components/ErrorBoundary";

interface Recipe {
  id: string;
  title: string;
  servings: number;
  ingredients: { amount: string; unit: string; name: string }[];
}

const STORAGE_KEY = "rk-grocery-checked";

function loadChecked(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch {
    return new Set();
  }
}

function saveChecked(checked: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...checked]));
}

function GroceryListContent() {
  const searchParams = useSearchParams();
  const recipeId = searchParams.get("recipeId");
  const mealPlanId = searchParams.get("mealPlanId");

  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(recipeId ? [recipeId] : []);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [checkedNames, setCheckedNames] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState("");
  const [mealPlanServings, setMealPlanServings] = useState<Map<string, { override: number | null; base: number }>>(new Map());

  useEffect(() => {
    setCheckedNames(loadChecked());
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allRes = await fetch("/api/recipes?limit=500");
      if (!allRes.ok) throw new Error("Failed to load recipes");
      const allJson = await allRes.json();
      setAllRecipes(allJson.data || []);

      if (mealPlanId) {
        const planRes = await fetch(`/api/meal-plans/${mealPlanId}`);
        if (!planRes.ok) throw new Error("Failed to load meal plan");
        const plan = await planRes.json();
        const ids = plan.recipes.map((r: { recipeId: string }) => r.recipeId);
        setSelectedIds(ids);
        // Store serving overrides from meal plan
        const overrides = new Map<string, { override: number | null; base: number }>();
        for (const r of plan.recipes) {
          overrides.set(r.recipeId, { override: r.servingsOverride, base: r.recipeServings });
        }
        setMealPlanServings(overrides);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [mealPlanId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Rebuild grocery list when selections change
  useEffect(() => {
    const selected = allRecipes.filter((r) => selectedIds.includes(r.id));
    const inputs = selected.map((recipe) => {
      const mpData = mealPlanServings.get(recipe.id);
      const servingMultiplier = mpData?.override && mpData.base
        ? mpData.override / mpData.base
        : 1;
      return {
        recipeTitle: recipe.title,
        servingMultiplier,
        ingredients: recipe.ingredients,
      };
    });
    const combined = combineIngredients(inputs);
    // Restore checked state
    for (const item of combined) {
      if (checkedNames.has(item.name)) {
        item.checked = true;
      }
    }
    setGroceryItems(combined);
  }, [selectedIds, allRecipes, mealPlanServings, checkedNames]);

  const toggleItem = (name: string) => {
    setCheckedNames((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      saveChecked(next);
      return next;
    });
    setGroceryItems((prev) =>
      prev.map((item) => item.name === name ? { ...item, checked: !item.checked } : item)
    );
  };

  const clearChecked = () => {
    setCheckedNames(new Set());
    saveChecked(new Set());
    setGroceryItems((prev) => prev.map((item) => ({ ...item, checked: false })));
  };

  const toggleRecipe = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]);
  };

  const filteredItems = search
    ? groceryItems.filter((i) => i.displayName.toLowerCase().includes(search.toLowerCase()))
    : groceryItems;

  const uncheckedItems = filteredItems.filter((i) => !i.checked);
  const checkedItems = filteredItems.filter((i) => i.checked);

  if (error) return <ErrorMessage message={error} retry={fetchData} />;
  if (loading) return <div className="animate-pulse bg-white rounded-xl h-64 border border-gray-200" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Grocery List</h1>
          {groceryItems.length > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {uncheckedItems.length} remaining, {checkedItems.length} checked
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()}
            className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200">
            Print
          </button>
          <button onClick={() => setShowPicker(!showPicker)}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 text-sm">
            {showPicker ? "Done" : "+ Add Recipes"}
          </button>
        </div>
      </div>

      {/* Print header */}
      <div className="hidden print:block mb-4">
        <h1 className="text-xl font-bold">Grocery List</h1>
        <p className="text-sm text-gray-500">{selectedIds.length} recipe(s)</p>
      </div>

      {/* Recipe picker */}
      {showPicker && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 print:hidden">
          <h3 className="font-medium text-gray-900 mb-3">Select recipes for your grocery list</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {allRecipes.map((recipe) => (
              <label key={recipe.id} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                <input type="checkbox" checked={selectedIds.includes(recipe.id)}
                  onChange={() => toggleRecipe(recipe.id)} className="w-4 h-4 text-emerald-600 rounded accent-emerald-600" />
                <span className="text-sm text-gray-700">{recipe.title}</span>
                <span className="text-xs text-gray-400 ml-auto">{recipe.ingredients.length} items</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Search */}
      {groceryItems.length > 5 && (
        <div className="mb-4 print:hidden">
          <input type="text" placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
      )}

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
          {/* Unchecked items */}
          {uncheckedItems.map((item) => (
            <div key={item.name}
              className="flex items-start gap-3 p-3 cursor-pointer hover:bg-gray-50 active:bg-gray-100"
              onClick={() => toggleItem(item.name)}>
              <input type="checkbox" checked={false} readOnly className="grocery-check mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-medium text-gray-900">{item.displayName}</span>
                  {item.amount > 0 && (
                    <span className="text-sm text-gray-500">
                      {formatAmount(item.amount)} {displayUnit(item.unit, item.amount)}
                    </span>
                  )}
                </div>
                {item.recipeSources.length > 1 && (
                  <p className="text-xs text-gray-400 mt-0.5">{item.recipeSources.join(", ")}</p>
                )}
              </div>
            </div>
          ))}

          {/* Checked items */}
          {checkedItems.length > 0 && (
            <div className="p-3 bg-gray-50 print:hidden">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                  Checked off ({checkedItems.length})
                </p>
                <button onClick={clearChecked} className="text-xs text-gray-400 hover:text-red-500">Clear all</button>
              </div>
              {checkedItems.map((item) => (
                <div key={item.name} className="flex items-start gap-3 py-1.5 cursor-pointer" onClick={() => toggleItem(item.name)}>
                  <input type="checkbox" checked={true} readOnly className="grocery-check mt-0.5" />
                  <span className="text-sm text-gray-400 line-through">{item.displayName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GroceryListPage() {
  return <Suspense><GroceryListContent /></Suspense>;
}
