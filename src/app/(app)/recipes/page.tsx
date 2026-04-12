"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface Recipe {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  totalTime?: number;
  servings?: number;
  categories: Category[];
}

function RecipesList() {
  const searchParams = useSearchParams();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") || "");
  const [loading, setLoading] = useState(true);

  const fetchRecipes = async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (activeCategory) params.set("category", activeCategory);
    const res = await fetch(`/api/recipes?${params}`);
    const data = await res.json();
    setRecipes(data);
    setLoading(false);
  };

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(fetchRecipes, 300);
    return () => clearTimeout(timer);
  }, [search, activeCategory]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Recipes</h1>
        <Link
          href="/recipes/new"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors"
        >
          + Add Recipe
        </Link>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search recipes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      {/* Category filter */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveCategory("")}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              !activeCategory
                ? "bg-emerald-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(activeCategory === cat.slug ? "" : cat.slug)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors`}
              style={
                activeCategory === cat.slug
                  ? { backgroundColor: cat.color, color: "white" }
                  : { backgroundColor: cat.color + "20", color: cat.color }
              }
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Recipe grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 h-64 animate-pulse" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <div className="text-4xl mb-3">&#128269;</div>
          <p className="text-gray-500">No recipes found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
            >
              {recipe.imageUrl ? (
                <img src={recipe.imageUrl} alt={recipe.title} className="w-full h-40 object-cover" />
              ) : (
                <div className="w-full h-40 bg-emerald-50 flex items-center justify-center text-4xl">
                  &#127869;
                </div>
              )}
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 line-clamp-1">{recipe.title}</h3>
                {recipe.description && (
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{recipe.description}</p>
                )}
                <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                  {recipe.totalTime && <span>{recipe.totalTime} min</span>}
                  {recipe.servings && <span>{recipe.servings} servings</span>}
                </div>
                {recipe.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {recipe.categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: cat.color + "20", color: cat.color }}
                      >
                        {cat.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RecipesPage() {
  return (
    <Suspense>
      <RecipesList />
    </Suspense>
  );
}
