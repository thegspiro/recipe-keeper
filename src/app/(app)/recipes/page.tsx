"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/ErrorBoundary";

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
  isFavorite?: number;
  categories: Category[];
}

function RecipesList() {
  const searchParams = useSearchParams();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") || "");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (activeCategory) params.set("category", activeCategory);
      if (favoritesOnly) params.set("favorites", "1");
      params.set("page", String(page));
      params.set("limit", "24");
      const res = await fetch(`/api/recipes?${params}`);
      if (!res.ok) throw new Error("Failed to load recipes");
      const json = await res.json();
      setRecipes(json.data || []);
      setTotalPages(json.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [search, activeCategory, favoritesOnly, page]);

  useEffect(() => {
    fetch("/api/categories").then((res) => res.json()).then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchRecipes, 300);
    return () => clearTimeout(timer);
  }, [fetchRecipes]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, activeCategory, favoritesOnly]);

  const toggleFavorite = async (e: React.MouseEvent, id: string, current: number) => {
    e.preventDefault();
    e.stopPropagation();
    await fetch(`/api/recipes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: current ? 0 : 1 }),
    });
    setRecipes((prev) => prev.map((r) => r.id === id ? { ...r, isFavorite: current ? 0 : 1 } : r));
  };

  if (error) return <ErrorMessage message={error} retry={fetchRecipes} />;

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
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => { setActiveCategory(""); setFavoritesOnly(false); }}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            !activeCategory && !favoritesOnly
              ? "bg-emerald-600 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          All
        </button>
        <button
          onClick={() => { setFavoritesOnly(!favoritesOnly); setActiveCategory(""); }}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            favoritesOnly
              ? "bg-red-500 text-white"
              : "bg-red-50 text-red-500 hover:bg-red-100"
          }`}
        >
          &#9829; Favorites
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => { setActiveCategory(activeCategory === cat.slug ? "" : cat.slug); setFavoritesOnly(false); }}
            className="px-3 py-1.5 rounded-full text-sm font-medium transition-colors"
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
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recipes.map((recipe) => (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow relative"
              >
                {recipe.imageUrl ? (
                  <Image src={recipe.imageUrl} alt={recipe.title} width={640} height={320} unoptimized className="w-full h-40 object-cover" />
                ) : (
                  <div className="w-full h-40 bg-emerald-50 flex items-center justify-center text-4xl">&#127869;</div>
                )}
                <button
                  onClick={(e) => toggleFavorite(e, recipe.id, recipe.isFavorite || 0)}
                  className="absolute top-2 right-2 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white"
                >
                  {recipe.isFavorite ? <span className="text-red-500">&#9829;</span> : <span className="text-gray-400">&#9825;</span>}
                </button>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 line-clamp-2">{recipe.title}</h3>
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-30 hover:bg-gray-50"
              >
                &larr; Prev
              </button>
              <span className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-30 hover:bg-gray-50"
              >
                Next &rarr;
              </button>
            </div>
          )}
        </>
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
