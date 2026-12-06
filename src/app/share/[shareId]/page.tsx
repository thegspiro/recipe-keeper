"use client";

import { useEffect, useState, use } from "react";
import Image from "next/image";

interface Ingredient {
  amount: string;
  unit: string;
  name: string;
}

interface InstructionStep {
  step: number;
  text: string;
}

interface SharedRecipe {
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
}

export default function SharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = use(params);
  const [recipe, setRecipe] = useState<SharedRecipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/share/${shareId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then(setRecipe)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse bg-white rounded-xl h-96 w-full max-w-2xl border border-gray-200" />
      </div>
    );
  }

  if (notFound || !recipe) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-3">&#128533;</div>
          <h1 className="text-xl font-semibold text-gray-900">Recipe not found</h1>
          <p className="text-gray-500 mt-1">This shared recipe may have been removed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-6">
          <p className="text-sm text-gray-400 mb-2">Shared via RecipeKeeper</p>
        </div>

        {recipe.imageUrl && (
          <Image
            src={recipe.imageUrl}
            alt={recipe.title}
            width={1200}
            height={640}
            unoptimized
            loading="eager"
            className="w-full h-64 object-cover rounded-xl mb-6"
          />
        )}

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">{recipe.title}</h1>
        {recipe.description && (
          <p className="text-gray-500 mb-4">{recipe.description}</p>
        )}

        {/* Meta */}
        <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-6">
          {recipe.prepTime && <span>Prep: {recipe.prepTime} min</span>}
          {recipe.cookTime && <span>Cook: {recipe.cookTime} min</span>}
          {recipe.totalTime && <span>Total: {recipe.totalTime} min</span>}
          {recipe.servings && <span>{recipe.servings} servings</span>}
        </div>

        {/* Source link */}
        {recipe.sourceUrl && (
          <a
            href={recipe.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-emerald-600 hover:underline mb-6 inline-block"
          >
            View original recipe/video &rarr;
          </a>
        )}

        {/* Ingredients */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Ingredients</h2>
          <ul className="space-y-2">
            {recipe.ingredients.map((ing, idx) => (
              <li key={idx} className="flex items-baseline gap-2 text-gray-700">
                <span className="font-medium text-gray-900">
                  {ing.amount}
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
    </div>
  );
}
