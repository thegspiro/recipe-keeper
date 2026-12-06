"use client";

import { useCallback, useEffect, useState, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErrorMessage } from "@/components/ErrorBoundary";
import CookingTimer from "@/components/CookingTimer";
import { formatAmount } from "@/lib/grocery-utils";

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
  notes?: string;
  ingredients: Ingredient[];
  instructions: InstructionStep[];
  imageUrl?: string;
  sourceUrl?: string;
  prepTime?: number;
  cookTime?: number;
  totalTime?: number;
  servings?: number;
  isFavorite?: number;
  shareId?: string;
  categories: { id: string; name: string; slug: string; color: string }[];
  createdAt: string;
}

function scaleAmount(amount: string, multiplier: number): string {
  if (!amount || multiplier === 1) return amount;

  const unicodeFractions: Record<string, number> = {
    "\u00BD": 0.5, "\u00BC": 0.25, "\u00BE": 0.75,
    "\u2153": 1 / 3, "\u2154": 2 / 3, "\u215B": 0.125,
    "\u215C": 0.375, "\u215D": 0.625, "\u215E": 0.875,
  };

  let total = 0;
  let remaining = amount.trim();

  for (const [char, val] of Object.entries(unicodeFractions)) {
    if (remaining.includes(char)) {
      total += val;
      remaining = remaining.replace(char, "").trim();
    }
  }

  // Handle ranges: scale both ends
  if (remaining.includes("-") && !remaining.startsWith("-")) {
    const parts = remaining.split("-").map((p) => p.trim());
    const low = parseSimple(parts[0]) * multiplier;
    const high = parseSimple(parts[1]) * multiplier;
    return `${formatAmount(low + total * multiplier)}-${formatAmount(high)}`;
  }

  const parts = remaining.split(/\s+/);
  for (const part of parts) {
    if (part.includes("/")) {
      const [num, den] = part.split("/");
      total += parseInt(num) / parseInt(den);
    } else {
      const parsed = parseFloat(part);
      if (!isNaN(parsed)) total += parsed;
    }
  }

  if (total === 0) return amount;
  return formatAmount(total * multiplier);
}

function parseSimple(s: string): number {
  const parts = s.trim().split(/\s+/);
  let total = 0;
  for (const part of parts) {
    if (part.includes("/")) {
      const [n, d] = part.split("/");
      total += parseInt(n) / parseInt(d);
    } else {
      const p = parseFloat(part);
      if (!isNaN(p)) total += p;
    }
  }
  return total;
}

function PrintView({ recipe, servingMultiplier }: { recipe: Recipe; servingMultiplier: number }) {
  return (
    <div className="hidden print:block p-8">
      <h1 className="text-2xl font-bold mb-2">{recipe.title}</h1>
      {recipe.description && <p className="text-gray-600 mb-4">{recipe.description}</p>}
      <div className="flex gap-4 text-sm mb-4">
        {recipe.prepTime && <span>Prep: {recipe.prepTime}min</span>}
        {recipe.cookTime && <span>Cook: {recipe.cookTime}min</span>}
        {recipe.totalTime && <span>Total: {recipe.totalTime}min</span>}
        {recipe.servings && <span>Servings: {Math.round(recipe.servings * servingMultiplier)}</span>}
      </div>
      {recipe.sourceUrl && <p className="text-xs text-gray-500 mb-4">Source: {recipe.sourceUrl}</p>}
      <h2 className="font-bold text-lg mb-2">Ingredients</h2>
      <ul className="mb-6">
        {recipe.ingredients.map((ing, i) => (
          <li key={i} className="mb-1">
            {scaleAmount(ing.amount, servingMultiplier)} {ing.unit} {ing.name}
          </li>
        ))}
      </ul>
      <h2 className="font-bold text-lg mb-2">Instructions</h2>
      <ol className="list-decimal list-inside space-y-2">
        {recipe.instructions.map((inst, i) => (
          <li key={i}>{inst.text}</li>
        ))}
      </ol>
      {recipe.notes && (
        <>
          <h2 className="font-bold text-lg mt-6 mb-2">Notes</h2>
          <p>{recipe.notes}</p>
        </>
      )}
    </div>
  );
}

export default function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [servingMultiplier, setServingMultiplier] = useState(1);
  const [shareUrl, setShareUrl] = useState("");
  const [showShareModal, setShowShareModal] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesText, setNotesText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchRecipe = useCallback(() => {
    fetch(`/api/recipes/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Recipe not found");
        return res.json();
      })
      .then((data) => {
        setRecipe(data);
        setNotesText(data.notes || "");
        // Restore saved serving preference
        const saved = localStorage.getItem(`recipe-servings-${id}`);
        if (saved && data.servings) {
          setServingMultiplier(parseInt(saved) / data.servings);
        }
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, [id]);

  useEffect(() => { fetchRecipe(); }, [fetchRecipe]);

  const retry = () => {
    setLoading(true);
    setError(null);
    fetchRecipe();
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this recipe?")) return;
    setDeleting(true);
    await fetch(`/api/recipes/${id}`, { method: "DELETE" });
    router.push("/recipes");
  };

  const handleDuplicate = async () => {
    if (!recipe) return;
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${recipe.title} (Copy)`,
        description: recipe.description,
        notes: recipe.notes,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        imageUrl: recipe.imageUrl,
        sourceUrl: recipe.sourceUrl,
        sourceType: recipe.sourceUrl ? "url" : "manual",
        prepTime: recipe.prepTime,
        cookTime: recipe.cookTime,
        totalTime: recipe.totalTime,
        servings: recipe.servings,
        categoryIds: recipe.categories.map((c) => c.id),
      }),
    });
    const data = await res.json();
    router.push(`/recipes/${data.id}`);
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
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleServingChange = (newServings: number) => {
    if (recipe?.servings && newServings > 0) {
      const mult = newServings / recipe.servings;
      setServingMultiplier(mult);
      localStorage.setItem(`recipe-servings-${id}`, String(newServings));
    }
  };

  const toggleFavorite = async () => {
    if (!recipe) return;
    const newVal = recipe.isFavorite ? 0 : 1;
    await fetch(`/api/recipes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: newVal }),
    });
    setRecipe({ ...recipe, isFavorite: newVal });
  };

  const saveNotes = async () => {
    await fetch(`/api/recipes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: notesText }),
    });
    setRecipe((prev) => prev ? { ...prev, notes: notesText } : prev);
    setEditingNotes(false);
  };

  if (loading) return <div className="animate-pulse bg-white rounded-xl h-96 border border-gray-200" />;
  if (error) return <ErrorMessage message={error} retry={retry} />;
  if (!recipe) return (
    <div className="text-center py-16">
      <p className="text-gray-500">Recipe not found</p>
      <Link href="/recipes" className="text-emerald-600 hover:underline mt-2 inline-block">Back to recipes</Link>
    </div>
  );

  const currentServings = recipe.servings ? Math.round(recipe.servings * servingMultiplier) : null;

  // Group ingredients by their group field
  const ingredientGroups = new Map<string, Ingredient[]>();
  for (const ing of recipe.ingredients) {
    const group = ing.group || "";
    if (!ingredientGroups.has(group)) ingredientGroups.set(group, []);
    ingredientGroups.get(group)!.push(ing);
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Print view - hidden on screen */}
      <PrintView recipe={recipe} servingMultiplier={servingMultiplier} />

      {/* Screen view */}
      <div className="print:hidden">
        {/* Header */}
        {recipe.imageUrl && (
          <Image src={recipe.imageUrl} alt={recipe.title} width={1200} height={640} unoptimized loading="eager" className="w-full h-64 sm:h-80 object-cover rounded-xl mb-6" />
        )}

        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{recipe.title}</h1>
            {recipe.description && <p className="text-gray-500 mt-2">{recipe.description}</p>}
          </div>
          <button onClick={toggleFavorite} className="text-2xl flex-shrink-0 mt-1">
            {recipe.isFavorite ? <span className="text-red-500">&#9829;</span> : <span className="text-gray-300 hover:text-red-400">&#9825;</span>}
          </button>
        </div>

        {/* Meta + Timers */}
        <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-4 items-center">
          {recipe.prepTime && (
            <span className="flex items-center gap-1">
              <span>&#9201;</span> Prep: {recipe.prepTime}m
              <CookingTimer initialMinutes={recipe.prepTime} label="Prep" />
            </span>
          )}
          {recipe.cookTime && (
            <span className="flex items-center gap-1">
              <span>&#128293;</span> Cook: {recipe.cookTime}m
              <CookingTimer initialMinutes={recipe.cookTime} label="Cook" />
            </span>
          )}
          {recipe.totalTime && (
            <span className="flex items-center gap-1">
              <span>&#128339;</span> Total: {recipe.totalTime}m
            </span>
          )}
        </div>

        {/* Categories */}
        {recipe.categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {recipe.categories.map((cat) => (
              <Link key={cat.id} href={`/recipes?category=${cat.slug}`}
                className="text-xs px-2 py-1 rounded-full"
                style={{ backgroundColor: cat.color + "20", color: cat.color }}>
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        {/* Source */}
        {recipe.sourceUrl && (
          <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer"
            className="text-sm text-emerald-600 hover:underline mb-4 inline-block">
            View original recipe &rarr;
          </a>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mb-6 border-t border-b border-gray-200 py-3">
          <Link href={`/recipes/${id}/edit`} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200">Edit</Link>
          <button onClick={handleShare} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm hover:bg-blue-100">Share</button>
          <Link href={`/grocery-list?recipeId=${id}`} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm hover:bg-emerald-100">Grocery List</Link>
          <button onClick={handleDuplicate} className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm hover:bg-purple-100">Duplicate</button>
          <button onClick={() => window.print()} className="px-3 py-1.5 bg-gray-50 text-gray-700 rounded-lg text-sm hover:bg-gray-100">Print</button>
          <button onClick={() => setShowNotes(!showNotes)} className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-sm hover:bg-amber-100">
            Notes{recipe.notes ? " *" : ""}
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 ml-auto">
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>

        {/* Notes */}
        {showNotes && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-amber-900 text-sm">Personal Notes</h3>
              {!editingNotes && (
                <button onClick={() => setEditingNotes(true)} className="text-xs text-amber-700 hover:text-amber-900">Edit</button>
              )}
            </div>
            {editingNotes ? (
              <>
                <textarea value={notesText} onChange={(e) => setNotesText(e.target.value)} rows={3}
                  placeholder="Add your cooking notes, modifications, tips..."
                  className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white" />
                <div className="flex gap-2 mt-2">
                  <button onClick={saveNotes} className="px-3 py-1 bg-amber-600 text-white rounded-md text-sm hover:bg-amber-700">Save</button>
                  <button onClick={() => { setEditingNotes(false); setNotesText(recipe.notes || ""); }}
                    className="px-3 py-1 text-amber-700 text-sm">Cancel</button>
                </div>
              </>
            ) : (
              <p className="text-sm text-amber-800 whitespace-pre-wrap">{recipe.notes || "No notes yet. Click Edit to add some."}</p>
            )}
          </div>
        )}

        {/* Share Modal */}
        {showShareModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowShareModal(false)}>
            <div className="bg-white rounded-xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-semibold text-gray-900 mb-3">Share Recipe</h3>
              <p className="text-sm text-gray-500 mb-3">Anyone with this link can view the recipe and the original source (no login required).</p>
              <div className="flex gap-2">
                <input type="text" value={shareUrl} readOnly className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50" />
                <button onClick={copyShareUrl} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              <button onClick={() => setShowShareModal(false)} className="mt-4 text-sm text-gray-500 hover:text-gray-700">Close</button>
            </div>
          </div>
        )}

        {/* Ingredients with scaling and grouping */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Ingredients</h2>
            {currentServings !== null && (
              <div className="flex items-center gap-2">
                <button onClick={() => handleServingChange(currentServings - 1)}
                  className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200 text-lg"
                  disabled={currentServings <= 1}>-</button>
                <span className="text-sm font-medium text-gray-700 min-w-[5rem] text-center">{currentServings} servings</span>
                <button onClick={() => handleServingChange(currentServings + 1)}
                  className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200 text-lg">+</button>
              </div>
            )}
          </div>
          {Array.from(ingredientGroups.entries()).map(([group, ings]) => (
            <div key={group || "__default"} className="mb-4 last:mb-0">
              {group && <h3 className="text-sm font-semibold text-emerald-700 mb-2 uppercase tracking-wide">{group}</h3>}
              <ul className="space-y-2">
                {ings.map((ing, idx) => (
                  <li key={idx} className="flex items-baseline gap-2 text-gray-700">
                    <span className="font-medium text-gray-900 min-w-fit">
                      {scaleAmount(ing.amount, servingMultiplier)}{ing.unit ? ` ${ing.unit}` : ""}
                    </span>
                    <span>{ing.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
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
    </div>
  );
}
