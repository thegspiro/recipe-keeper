"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Ingredient {
  amount: string;
  unit: string;
  name: string;
  group?: string;
}

interface InstructionStep {
  step: number;
  text: string;
}

interface Recipe {
  id: string;
  title: string;
  description?: string;
  ingredients: Ingredient[];
  instructions: InstructionStep[];
  imageUrl?: string;
  sourceUrl?: string;
  prepTime?: number;
  cookTime?: number;
  totalTime?: number;
  servings?: number;
  shareId?: string;
  categories: { id: string; name: string; slug: string; color: string }[];
  createdAt: string;
}

function scaleAmount(amount: string, multiplier: number): string {
  if (!amount) return "";
  // Handle fractions like "1/2", "1 1/2"
  const parts = amount.trim().split(/\s+/);
  let total = 0;
  for (const part of parts) {
    if (part.includes("/")) {
      const [num, den] = part.split("/");
      total += parseInt(num) / parseInt(den);
    } else {
      const parsed = parseFloat(part);
      if (!isNaN(parsed)) total += parsed;
    }
  }
  // Handle unicode fractions
  const unicodeFractions: Record<string, number> = {
    "\u00BD": 0.5, "\u00BC": 0.25, "\u00BE": 0.75,
    "\u2153": 1 / 3, "\u2154": 2 / 3, "\u215B": 0.125,
    "\u215C": 0.375, "\u215D": 0.625, "\u215E": 0.875,
  };
  for (const [char, val] of Object.entries(unicodeFractions)) {
    if (amount.includes(char)) total += val;
  }

  if (total === 0) return amount;
  const scaled = total * multiplier;
  // Format nicely
  if (Number.isInteger(scaled)) return scaled.toString();
  // Check common fractions
  const frac = scaled % 1;
  const whole = Math.floor(scaled);
  const fractionMap: [number, string][] = [
    [0.25, "\u00BC"], [0.33, "\u2153"], [0.5, "\u00BD"],
    [0.66, "\u2154"], [0.75, "\u00BE"],
  ];
  for (const [val, symbol] of fractionMap) {
    if (Math.abs(frac - val) < 0.05) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }
  return scaled.toFixed(1).replace(/\.0$/, "");
}

export default function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [servingMultiplier, setServingMultiplier] = useState(1);
  const [shareUrl, setShareUrl] = useState("");
  const [showShareModal, setShowShareModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch(`/api/recipes/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setRecipe(data);
        setLoading(false);
      });
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this recipe?")) return;
    setDeleting(true);
    await fetch(`/api/recipes/${id}`, { method: "DELETE" });
    router.push("/recipes");
  };

  const handleShare = async () => {
    const res = await fetch(`/api/recipes/${id}/share`, { method: "POST" });
    const data = await res.json();
    const url = `${window.location.origin}/share/${data.shareId}`;
    setShareUrl(url);
    setShowShareModal(true);
  };

  const copyShareUrl = () => {
    navigator.clipboard.writeText(shareUrl);
  };

  const handleServingChange = (newServings: number) => {
    if (recipe?.servings && newServings > 0) {
      setServingMultiplier(newServings / recipe.servings);
    }
  };

  if (loading) {
    return <div className="animate-pulse bg-white rounded-xl h-96 border border-gray-200" />;
  }

  if (!recipe) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Recipe not found</p>
        <Link href="/recipes" className="text-emerald-600 hover:underline mt-2 inline-block">
          Back to recipes
        </Link>
      </div>
    );
  }

  const currentServings = recipe.servings ? Math.round(recipe.servings * servingMultiplier) : null;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      {recipe.imageUrl && (
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          className="w-full h-64 sm:h-80 object-cover rounded-xl mb-6"
        />
      )}

      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{recipe.title}</h1>
          {recipe.description && (
            <p className="text-gray-500 mt-2">{recipe.description}</p>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-4">
        {recipe.prepTime && (
          <span className="flex items-center gap-1">
            <span>&#9201;</span> Prep: {recipe.prepTime} min
          </span>
        )}
        {recipe.cookTime && (
          <span className="flex items-center gap-1">
            <span>&#128293;</span> Cook: {recipe.cookTime} min
          </span>
        )}
        {recipe.totalTime && (
          <span className="flex items-center gap-1">
            <span>&#128339;</span> Total: {recipe.totalTime} min
          </span>
        )}
      </div>

      {/* Categories */}
      {recipe.categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {recipe.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/recipes?category=${cat.slug}`}
              className="text-xs px-2 py-1 rounded-full"
              style={{ backgroundColor: cat.color + "20", color: cat.color }}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {/* Source */}
      {recipe.sourceUrl && (
        <a
          href={recipe.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-emerald-600 hover:underline mb-4 inline-block"
        >
          View original recipe &rarr;
        </a>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 mb-6 border-t border-b border-gray-200 py-3">
        <Link
          href={`/recipes/${id}/edit`}
          className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors"
        >
          Edit
        </Link>
        <button
          onClick={handleShare}
          className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm hover:bg-blue-100 transition-colors"
        >
          Share
        </button>
        <Link
          href={`/grocery-list?recipeId=${id}`}
          className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm hover:bg-emerald-100 transition-colors"
        >
          Grocery List
        </Link>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 transition-colors ml-auto"
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowShareModal(false)}>
          <div className="bg-white rounded-xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-gray-900 mb-3">Share Recipe</h3>
            <p className="text-sm text-gray-500 mb-3">Anyone with this link can view the recipe (no login required).</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50"
              />
              <button
                onClick={copyShareUrl}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700"
              >
                Copy
              </button>
            </div>
            <button
              onClick={() => setShowShareModal(false)}
              className="mt-4 text-sm text-gray-500 hover:text-gray-700"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Ingredients with scaling */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Ingredients</h2>
          {currentServings !== null && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleServingChange(currentServings - 1)}
                className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200"
                disabled={currentServings <= 1}
              >
                -
              </button>
              <span className="text-sm font-medium text-gray-700 min-w-[4.5rem] text-center">
                {currentServings} servings
              </span>
              <button
                onClick={() => handleServingChange(currentServings + 1)}
                className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200"
              >
                +
              </button>
            </div>
          )}
        </div>
        <ul className="space-y-2">
          {recipe.ingredients.map((ing, idx) => (
            <li key={idx} className="flex items-baseline gap-2 text-gray-700">
              <span className="font-medium text-gray-900 min-w-fit">
                {scaleAmount(ing.amount, servingMultiplier)}
                {ing.unit ? ` ${ing.unit}` : ""}
              </span>
              <span>{ing.name}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Instructions */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Instructions</h2>
        <ol className="space-y-4">
          {recipe.instructions.map((inst, idx) => (
            <li key={idx} className="flex gap-4">
              <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-semibold mt-0.5">
                {inst.step}
              </span>
              <p className="text-gray-700 leading-relaxed">{inst.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
