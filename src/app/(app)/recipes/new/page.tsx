"use client";

import { useState, useEffect } from "react";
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

interface Category {
  id: string;
  name: string;
  color: string;
}

export default function NewRecipePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"choose" | "url" | "manual">("choose");
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [prepTime, setPrepTime] = useState("");
  const [cookTime, setCookTime] = useState("");
  const [totalTime, setTotalTime] = useState("");
  const [servings, setServings] = useState("4");
  const [ingredients, setIngredients] = useState<Ingredient[]>([{ amount: "", unit: "", name: "" }]);
  const [instructions, setInstructions] = useState<InstructionStep[]>([{ step: 1, text: "" }]);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then(setCategories);
  }, []);

  const handleImport = async () => {
    setImporting(true);
    setImportError("");
    try {
      const res = await fetch("/api/recipes/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: importUrl }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to import");
      }
      const data = await res.json();
      setTitle(data.title || "");
      setDescription(data.description || "");
      setImageUrl(data.imageUrl || "");
      setSourceUrl(data.sourceUrl || "");
      setPrepTime(data.prepTime?.toString() || "");
      setCookTime(data.cookTime?.toString() || "");
      setTotalTime(data.totalTime?.toString() || "");
      setServings(data.servings?.toString() || "4");
      setIngredients(data.ingredients?.length > 0 ? data.ingredients : [{ amount: "", unit: "", name: "" }]);
      setInstructions(
        data.instructions?.length > 0
          ? data.instructions
          : [{ step: 1, text: "" }]
      );
      setMode("manual"); // Switch to manual mode to let user review/edit
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);

    const filteredIngredients = ingredients.filter((i) => i.name.trim());
    const filteredInstructions = instructions
      .filter((i) => i.text.trim())
      .map((inst, idx) => ({ step: idx + 1, text: inst.text }));

    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        imageUrl,
        sourceUrl,
        sourceType: sourceUrl ? "url" : "manual",
        prepTime: prepTime ? parseInt(prepTime) : null,
        cookTime: cookTime ? parseInt(cookTime) : null,
        totalTime: totalTime ? parseInt(totalTime) : null,
        servings: servings ? parseInt(servings) : 4,
        ingredients: filteredIngredients,
        instructions: filteredInstructions,
        categoryIds: selectedCategoryIds,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      router.push(`/recipes/${data.id}`);
    }
    setSaving(false);
  };

  const addIngredient = () => setIngredients([...ingredients, { amount: "", unit: "", name: "" }]);
  const removeIngredient = (idx: number) => setIngredients(ingredients.filter((_, i) => i !== idx));
  const updateIngredient = (idx: number, field: keyof Ingredient, value: string) => {
    const updated = [...ingredients];
    updated[idx] = { ...updated[idx], [field]: value };
    setIngredients(updated);
  };

  const addInstruction = () =>
    setInstructions([...instructions, { step: instructions.length + 1, text: "" }]);
  const removeInstruction = (idx: number) =>
    setInstructions(instructions.filter((_, i) => i !== idx).map((inst, i) => ({ ...inst, step: i + 1 })));
  const updateInstruction = (idx: number, text: string) => {
    const updated = [...instructions];
    updated[idx] = { ...updated[idx], text };
    setInstructions(updated);
  };

  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  if (mode === "choose") {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Add Recipe</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <button
            onClick={() => setMode("url")}
            className="bg-white rounded-xl border border-gray-200 p-6 text-center hover:shadow-md transition-shadow"
          >
            <div className="text-3xl mb-2">&#128279;</div>
            <h3 className="font-semibold text-gray-900">Import from URL</h3>
            <p className="text-sm text-gray-500 mt-1">Paste a link from a recipe website</p>
          </button>
          <button
            onClick={() => setMode("manual")}
            className="bg-white rounded-xl border border-gray-200 p-6 text-center hover:shadow-md transition-shadow"
          >
            <div className="text-3xl mb-2">&#9997;</div>
            <h3 className="font-semibold text-gray-900">Enter Manually</h3>
            <p className="text-sm text-gray-500 mt-1">Type in a recipe by hand</p>
          </button>
        </div>
      </div>
    );
  }

  if (mode === "url") {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Import from URL</h1>
        <div className="max-w-lg bg-white rounded-xl border border-gray-200 p-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Recipe URL</label>
          <input
            type="url"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="https://www.example.com/recipe/..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            autoFocus
          />
          {importError && <p className="text-red-500 text-sm mt-2">{importError}</p>}
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => setMode("choose")}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Back
            </button>
            <button
              onClick={handleImport}
              disabled={!importUrl || importing}
              className="flex-1 bg-emerald-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {importing ? "Importing..." : "Import Recipe"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {sourceUrl ? "Review Imported Recipe" : "New Recipe"}
        </h1>
      </div>

      <div className="space-y-6 max-w-2xl">
        {/* Basic info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Basic Info</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source URL</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Original recipe link"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prep (min)</label>
                <input type="number" value={prepTime} onChange={(e) => setPrepTime(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cook (min)</label>
                <input type="number" value={cookTime} onChange={(e) => setCookTime(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Total (min)</label>
                <input type="number" value={totalTime} onChange={(e) => setTotalTime(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Servings</label>
                <input type="number" value={servings} onChange={(e) => setServings(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Categories</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className="px-3 py-1 rounded-full text-sm font-medium transition-colors"
                  style={
                    selectedCategoryIds.includes(cat.id)
                      ? { backgroundColor: cat.color, color: "white" }
                      : { backgroundColor: cat.color + "20", color: cat.color }
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Ingredients */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Ingredients</h2>
          <div className="space-y-2">
            {ingredients.map((ing, idx) => (
              <div key={idx} className="flex gap-2 items-start">
                <input
                  type="text"
                  placeholder="Amt"
                  value={ing.amount}
                  onChange={(e) => updateIngredient(idx, "amount", e.target.value)}
                  className="w-16 px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Unit"
                  value={ing.unit}
                  onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                  className="w-20 px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Ingredient name"
                  value={ing.name}
                  onChange={(e) => updateIngredient(idx, "name", e.target.value)}
                  className="flex-1 px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeIngredient(idx)}
                    className="text-gray-400 hover:text-red-500 p-2"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addIngredient}
            className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
          >
            + Add Ingredient
          </button>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Instructions</h2>
          <div className="space-y-3">
            {instructions.map((inst, idx) => (
              <div key={idx} className="flex gap-3 items-start">
                <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-medium mt-1">
                  {idx + 1}
                </span>
                <textarea
                  value={inst.text}
                  onChange={(e) => updateInstruction(idx, e.target.value)}
                  rows={2}
                  placeholder={`Step ${idx + 1}`}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {instructions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeInstruction(idx)}
                    className="text-gray-400 hover:text-red-500 p-2"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addInstruction}
            className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
          >
            + Add Step
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim() || saving}
            className="flex-1 bg-emerald-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Recipe"}
          </button>
        </div>
      </div>
    </div>
  );
}
