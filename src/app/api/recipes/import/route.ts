import { NextRequest, NextResponse } from "next/server";
import { scrapeRecipe } from "@/lib/scraper";
import { importUrlSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  let body;
  try {
    body = importUrlSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
  }

  try {
    const recipe = await scrapeRecipe(body.url);
    return NextResponse.json(recipe);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to import recipe";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
