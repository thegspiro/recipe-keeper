import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const recipes = sqliteTable("recipes", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  notes: text("notes"),
  ingredients: text("ingredients").notNull(), // JSON array of { amount, unit, name, group? }
  instructions: text("instructions").notNull(), // JSON array of { step, text }
  imageUrl: text("image_url"),
  sourceUrl: text("source_url"),
  sourceType: text("source_type").notNull().default("manual"), // "manual" | "url"
  prepTime: integer("prep_time"), // minutes
  cookTime: integer("cook_time"), // minutes
  totalTime: integer("total_time"), // minutes
  servings: integer("servings").default(4),
  isFavorite: integer("is_favorite").default(0), // 0 or 1
  shareId: text("share_id"), // unique ID for public sharing
  createdAt: text("created_at").notNull().default("(datetime('now'))"),
  updatedAt: text("updated_at").notNull().default("(datetime('now'))"),
});

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  color: text("color").notNull().default("#6366f1"), // hex color
  createdAt: text("created_at").notNull().default("(datetime('now'))"),
});

export const recipeCategories = sqliteTable("recipe_categories", {
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
});

export const mealPlans = sqliteTable("meal_plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull().default("(datetime('now'))"),
});

export const mealPlanRecipes = sqliteTable("meal_plan_recipes", {
  id: text("id").primaryKey(),
  mealPlanId: text("meal_plan_id")
    .notNull()
    .references(() => mealPlans.id, { onDelete: "cascade" }),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  servingsOverride: integer("servings_override"),
});

// TypeScript types derived from schema
export type Recipe = typeof recipes.$inferSelect;
export type NewRecipe = typeof recipes.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type MealPlan = typeof mealPlans.$inferSelect;
export type MealPlanRecipe = typeof mealPlanRecipes.$inferSelect;

// Ingredient type used in JSON
export interface Ingredient {
  amount: string;
  unit: string;
  name: string;
  group?: string;
}

// Instruction step type
export interface InstructionStep {
  step: number;
  text: string;
}
