// Ingredient normalization and smart combining for grocery lists

const UNIT_ALIASES: Record<string, string> = {
  cup: "cup", cups: "cup",
  tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp",
  teaspoon: "tsp", teaspoons: "tsp", tsp: "tsp",
  ounce: "oz", ounces: "oz", oz: "oz",
  pound: "lb", pounds: "lb", lbs: "lb", lb: "lb",
  gram: "g", grams: "g", g: "g",
  kilogram: "kg", kilograms: "kg", kg: "kg",
  milliliter: "ml", milliliters: "ml", ml: "ml",
  liter: "l", liters: "l", l: "l",
  quart: "qt", quarts: "qt", qt: "qt",
  pint: "pt", pints: "pt", pt: "pt",
  gallon: "gal", gallons: "gal", gal: "gal",
  can: "can", cans: "can",
  package: "pkg", packages: "pkg", pkg: "pkg",
  bunch: "bunch", bunches: "bunch",
  clove: "clove", cloves: "clove",
  slice: "slice", slices: "slice",
  piece: "piece", pieces: "piece",
  stalk: "stalk", stalks: "stalk",
  head: "head", heads: "head",
  stick: "stick", sticks: "stick",
  sprig: "sprig", sprigs: "sprig",
  pinch: "pinch", pinches: "pinch",
  dash: "dash", dashes: "dash",
  handful: "handful", handfuls: "handful",
  drop: "drop", drops: "drop",
  large: "large", medium: "medium", small: "small",
  whole: "whole",
};

// Units that can be numerically summed
const SUMMABLE_UNITS = new Set([
  "cup", "tbsp", "tsp", "oz", "lb", "g", "kg", "ml", "l", "qt", "pt", "gal",
  "can", "pkg", "bunch", "clove", "slice", "piece", "stalk", "head",
  "stick", "sprig", "pinch", "dash", "handful", "drop",
]);

// Plural display form
const UNIT_PLURALS: Record<string, string> = {
  cup: "cups", tbsp: "tbsp", tsp: "tsp", oz: "oz", lb: "lbs",
  g: "g", kg: "kg", ml: "ml", l: "l", qt: "qt", pt: "pt", gal: "gal",
  can: "cans", pkg: "pkgs", bunch: "bunches", clove: "cloves",
  slice: "slices", piece: "pieces", stalk: "stalks", head: "heads",
  stick: "sticks", sprig: "sprigs", pinch: "pinches", dash: "dashes",
  handful: "handfuls", drop: "drops",
};

export function normalizeUnit(unit: string): string {
  return UNIT_ALIASES[unit.toLowerCase().trim()] || unit.toLowerCase().trim();
}

export function normalizeIngredientName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    // Remove trailing/leading articles
    .replace(/^(the|a|an)\s+/i, "")
    // Remove common modifiers for grouping (keep them in display)
    .replace(/\s*\(.*?\)\s*/g, " ")
    // Basic depluralize for common cases
    .replace(/ies$/, "y")     // berries -> berry
    .replace(/ves$/, "f")     // halves -> half
    .replace(/oes$/, "o")     // tomatoes -> tomato
    .replace(/(?<![s])es$/, "")  // peaches -> peach, but not "cheese"
    .replace(/(?<=[^sui])s$/, "") // carrots -> carrot, but not "hummus", "couscous"
    .trim();
}

export function parseAmount(amount: string): number {
  if (!amount) return 0;

  const unicodeFractions: Record<string, number> = {
    "\u00BD": 0.5, "\u00BC": 0.25, "\u00BE": 0.75,
    "\u2153": 1 / 3, "\u2154": 2 / 3, "\u215B": 0.125,
    "\u215C": 0.375, "\u215D": 0.625, "\u215E": 0.875,
  };

  let total = 0;
  let remaining = amount.trim();

  // Extract unicode fractions first
  for (const [char, val] of Object.entries(unicodeFractions)) {
    if (remaining.includes(char)) {
      total += val;
      remaining = remaining.replace(char, "").trim();
    }
  }

  // Handle ranges: take the average ("1-2" -> 1.5)
  if (remaining.includes("-")) {
    const parts = remaining.split("-").map((p) => p.trim());
    const low = parseSimpleNumber(parts[0]);
    const high = parseSimpleNumber(parts[1]);
    if (!isNaN(low) && !isNaN(high)) return total + (low + high) / 2;
  }

  // Handle remaining parts (whole numbers, fractions)
  const parts = remaining.split(/\s+/);
  for (const part of parts) {
    if (part.includes("/")) {
      const [num, den] = part.split("/");
      const n = parseInt(num);
      const d = parseInt(den);
      if (!isNaN(n) && !isNaN(d) && d !== 0) total += n / d;
    } else {
      const parsed = parseFloat(part);
      if (!isNaN(parsed)) total += parsed;
    }
  }

  return total;
}

function parseSimpleNumber(s: string): number {
  if (!s) return NaN;
  const parts = s.trim().split(/\s+/);
  let total = 0;
  for (const part of parts) {
    if (part.includes("/")) {
      const [n, d] = part.split("/");
      total += parseInt(n) / parseInt(d);
    } else {
      total += parseFloat(part);
    }
  }
  return total;
}

export function formatAmount(value: number): string {
  if (value === 0) return "";
  if (Number.isInteger(value)) return value.toString();

  const whole = Math.floor(value);
  const frac = value - whole;

  const fractionMap: [number, string][] = [
    [0.125, "\u215B"], [0.25, "\u00BC"], [1 / 3, "\u2153"],
    [0.375, "\u215C"], [0.5, "\u00BD"], [0.625, "\u215D"],
    [2 / 3, "\u2154"], [0.75, "\u00BE"], [0.875, "\u215E"],
  ];

  for (const [val, symbol] of fractionMap) {
    if (Math.abs(frac - val) < 0.04) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }

  return value.toFixed(1).replace(/\.0$/, "");
}

export function displayUnit(unit: string, amount: number): string {
  if (!unit) return "";
  const normalized = normalizeUnit(unit);
  if (amount > 1 && UNIT_PLURALS[normalized]) {
    return UNIT_PLURALS[normalized];
  }
  return normalized;
}

export interface GroceryItem {
  name: string;
  displayName: string;
  amount: number;
  unit: string;
  rawEntries: string[];
  recipeSources: string[];
  checked: boolean;
}

export interface IngredientInput {
  amount: string;
  unit: string;
  name: string;
}

export function combineIngredients(
  recipeIngredients: { recipeTitle: string; servingMultiplier: number; ingredients: IngredientInput[] }[]
): GroceryItem[] {
  const itemMap = new Map<string, GroceryItem>();

  for (const recipe of recipeIngredients) {
    for (const ing of recipe.ingredients) {
      if (!ing.name.trim()) continue;

      const normalizedName = normalizeIngredientName(ing.name);
      const normalizedUnit = normalizeUnit(ing.unit);
      const key = `${normalizedName}||${normalizedUnit}`;

      const parsedAmount = parseAmount(ing.amount) * recipe.servingMultiplier;
      const rawEntry = [ing.amount, ing.unit, ing.name].filter(Boolean).join(" ");

      if (itemMap.has(key)) {
        const existing = itemMap.get(key)!;
        existing.amount += parsedAmount;
        existing.rawEntries.push(rawEntry);
        if (!existing.recipeSources.includes(recipe.recipeTitle)) {
          existing.recipeSources.push(recipe.recipeTitle);
        }
      } else {
        itemMap.set(key, {
          name: normalizedName,
          displayName: ing.name.trim(),
          amount: parsedAmount,
          unit: normalizedUnit,
          rawEntries: [rawEntry],
          recipeSources: [recipe.recipeTitle],
          checked: false,
        });
      }
    }
  }

  return Array.from(itemMap.values()).sort((a, b) => a.displayName.localeCompare(b.displayName));
}
