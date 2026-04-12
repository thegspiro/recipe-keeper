"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Recipe {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  totalTime?: number;
  servings?: number;
  categories: { id: string; name: string; color: string }[];
  createdAt: string;
}

export default function HomePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recipes")
      .then((res) => res.json())
      .then((data) => {
        setRecipes(data);
        setLoading(false);
      });
  }, []);

  const recentRecipes = recipes.slice(0, 6);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-gray-500 mt-1">
            You have {recipes.length} recipe{recipes.length !== 1 ? "s" : ""} in your collection
          </p>
        </div>
        <Link
          href="/recipes/new"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors"
        >
          + Add Recipe
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 h-64 animate-pulse" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <div className="text-5xl mb-4">&#128214;</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No recipes yet</h2>
          <p className="text-gray-500 mb-6">Start building your collection by adding your first recipe</p>
          <Link
            href="/recipes/new"
            className="inline-block bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors"
          >
            Add Your First Recipe
          </Link>
        </div>
      ) : (
        <>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Recipes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentRecipes.map((recipe) => (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
              >
                {recipe.imageUrl ? (
                  <img
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    className="w-full h-40 object-cover"
                  />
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
          {recipes.length > 6 && (
            <div className="text-center mt-6">
              <Link href="/recipes" className="text-emerald-600 hover:text-emerald-700 font-medium">
                View all {recipes.length} recipes &rarr;
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
