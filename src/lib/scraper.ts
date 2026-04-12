import * as cheerio from "cheerio";
import type { Ingredient, InstructionStep } from "./db/schema";

const MAX_RESPONSE_SIZE = 5 * 1024 * 1024; // 5MB
const FETCH_TIMEOUT_MS = 15000;

interface ScrapedRecipe {
  title: string;
  description?: string;
  ingredients: Ingredient[];
  instructions: InstructionStep[];
  imageUrl?: string;
  prepTime?: number;
  cookTime?: number;
  totalTime?: number;
  servings?: number;
  sourceUrl: string;
}

function parseISODuration(duration: string): number | undefined {
  if (!duration) return undefined;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return undefined;
  const hours = parseInt(match[1] || "0");
  const minutes = parseInt(match[2] || "0");
  return hours * 60 + minutes;
}

function parseIngredientString(text: string): Ingredient {
  const cleaned = text.trim();
  // Handle ranges like "1-2 cups" and parenthetical notes like "1 can (15 oz)"
  const match = cleaned.match(
    /^([\d\s\/½¼¾⅓⅔⅛⅜⅝⅞.,-]+(?:-[\d\s\/½¼¾⅓⅔⅛⅜⅝⅞.,]+)?)\s*(cups?|tablespoons?|tbsp|teaspoons?|tsp|ounces?|oz|pounds?|lbs?|grams?|g|kilograms?|kg|ml|milliliters?|liters?|l|pinch(?:es)?|dash(?:es)?|cloves?|cans?|packages?|pkg|bunch(?:es)?|stalks?|heads?|pieces?|slices?|whole|large|medium|small|inches?|inch|quarts?|qt|pints?|pt|gallons?|gal|sticks?|sprigs?|handfuls?|drops?)?\s*(.*)/i
  );

  if (match && match[1].trim()) {
    return {
      amount: match[1].trim(),
      unit: (match[2] || "").trim(),
      name: match[3].trim() || cleaned,
    };
  }

  return { amount: "", unit: "", name: cleaned };
}

function extractJsonLd(
  $: cheerio.CheerioAPI
): Record<string, unknown> | null {
  const scripts = $('script[type="application/ld+json"]');
  for (let i = 0; i < scripts.length; i++) {
    try {
      const content = $(scripts[i]).html();
      if (!content) continue;
      const data = JSON.parse(content);

      // Handle @graph arrays
      if (data["@graph"]) {
        const recipe = data["@graph"].find(
          (item: Record<string, unknown>) =>
            item["@type"] === "Recipe" ||
            (Array.isArray(item["@type"]) &&
              (item["@type"] as string[]).includes("Recipe"))
        );
        if (recipe) return recipe;
      }

      // Direct Recipe type
      if (
        data["@type"] === "Recipe" ||
        (Array.isArray(data["@type"]) && data["@type"].includes("Recipe"))
      ) {
        return data;
      }

      // Array of items
      if (Array.isArray(data)) {
        const recipe = data.find(
          (item) =>
            item["@type"] === "Recipe" ||
            (Array.isArray(item["@type"]) && item["@type"].includes("Recipe"))
        );
        if (recipe) return recipe;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function parseInstructions(
  instructions: unknown
): InstructionStep[] {
  if (!instructions) return [];

  if (typeof instructions === "string") {
    return instructions
      .split(/\n+/)
      .filter((s) => s.trim())
      .map((text, i) => ({ step: i + 1, text: text.trim() }));
  }

  if (Array.isArray(instructions)) {
    const steps: InstructionStep[] = [];
    let stepNum = 1;
    for (const item of instructions) {
      if (typeof item === "string") {
        steps.push({ step: stepNum++, text: item.trim() });
      } else if (item["@type"] === "HowToStep") {
        steps.push({ step: stepNum++, text: (item.text || item.name || "").trim() });
      } else if (item["@type"] === "HowToSection") {
        const sectionSteps = parseInstructions(item.itemListElement);
        for (const s of sectionSteps) {
          steps.push({ step: stepNum++, text: s.text });
        }
      }
    }
    return steps;
  }

  return [];
}

function parseServings(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const match = value.match(/\d+/);
    return match ? parseInt(match[0]) : undefined;
  }
  if (Array.isArray(value) && value.length > 0) {
    return parseServings(value[0]);
  }
  return undefined;
}

export async function scrapeRecipe(url: string): Promise<ScrapedRecipe> {
  // Validate URL
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported");
  }

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; RecipeKeeper/1.0; +recipe-collector)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
  }

  // Check content type
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
    throw new Error("URL does not point to an HTML page");
  }

  // Check content length if available
  const contentLength = response.headers.get("content-length");
  if (contentLength && parseInt(contentLength) > MAX_RESPONSE_SIZE) {
    throw new Error("Response too large");
  }

  // Read with size limit
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Failed to read response");

  const chunks: Uint8Array[] = [];
  let totalSize = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalSize += value.length;
    if (totalSize > MAX_RESPONSE_SIZE) {
      reader.cancel();
      throw new Error("Response too large (exceeded 5MB)");
    }
    chunks.push(value);
  }

  const html = new TextDecoder().decode(
    chunks.reduce((acc, chunk) => {
      const merged = new Uint8Array(acc.length + chunk.length);
      merged.set(acc);
      merged.set(chunk, acc.length);
      return merged;
    }, new Uint8Array())
  );

  const $ = cheerio.load(html);
  const jsonLd = extractJsonLd($);

  if (jsonLd) {
    const ingredients: Ingredient[] = [];
    if (Array.isArray(jsonLd.recipeIngredient)) {
      for (const ing of jsonLd.recipeIngredient) {
        ingredients.push(parseIngredientString(String(ing)));
      }
    }

    const imageUrl = (() => {
      const img = jsonLd.image;
      if (typeof img === "string") return img;
      if (Array.isArray(img)) return typeof img[0] === "string" ? img[0] : img[0]?.url;
      if (img && typeof img === "object" && "url" in (img as Record<string, unknown>))
        return (img as Record<string, unknown>).url as string;
      return undefined;
    })();

    return {
      title: String(jsonLd.name || $("title").text() || "Untitled Recipe").slice(0, 200),
      description: jsonLd.description ? String(jsonLd.description).slice(0, 5000) : undefined,
      ingredients,
      instructions: parseInstructions(jsonLd.recipeInstructions),
      imageUrl,
      prepTime: parseISODuration(String(jsonLd.prepTime || "")),
      cookTime: parseISODuration(String(jsonLd.cookTime || "")),
      totalTime: parseISODuration(String(jsonLd.totalTime || "")),
      servings: parseServings(jsonLd.recipeYield),
      sourceUrl: url,
    };
  }

  // Fallback: try to extract from HTML structure
  const title = ($("h1").first().text().trim() || $("title").text().trim() || "Untitled Recipe").slice(0, 200);
  const description = $('meta[name="description"]').attr("content")?.slice(0, 5000) || undefined;
  const imageUrl =
    $('meta[property="og:image"]').attr("content") ||
    $("article img").first().attr("src") ||
    undefined;

  // Try to find ingredient lists
  const ingredients: Ingredient[] = [];
  $('[itemprop="recipeIngredient"], [class*="ingredient"] li').each((_, el) => {
    const text = $(el).text().trim();
    if (text && text.length < 500) ingredients.push(parseIngredientString(text));
  });

  // Try to find instruction lists
  const instructions: InstructionStep[] = [];
  let stepNum = 1;
  $('[itemprop="recipeInstructions"] li, [class*="instruction"] li, [class*="direction"] li, [class*="step"] p').each(
    (_, el) => {
      const text = $(el).text().trim();
      if (text && text.length < 5000) instructions.push({ step: stepNum++, text });
    }
  );

  return {
    title,
    description,
    ingredients,
    instructions,
    imageUrl,
    sourceUrl: url,
  };
}
