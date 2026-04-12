import { NextRequest, NextResponse } from "next/server";
import { scrapeRecipe } from "@/lib/scraper";

export async function POST(request: NextRequest) {
  const { url } = await request.json();

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  try {
    const recipe = await scrapeRecipe(url);
    return NextResponse.json(recipe);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to import recipe";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
