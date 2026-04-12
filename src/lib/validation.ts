import { z } from "zod";

export const ingredientSchema = z.object({
  amount: z.string().max(50),
  unit: z.string().max(50),
  name: z.string().max(200),
  group: z.string().max(100).optional(),
});

export const instructionSchema = z.object({
  step: z.number().int().positive(),
  text: z.string().max(5000),
});

export const createRecipeSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  imageUrl: z.string().url().max(2000).nullable().optional().or(z.literal("")),
  sourceUrl: z.string().url().max(2000).nullable().optional().or(z.literal("")),
  sourceType: z.enum(["manual", "url"]).optional().default("manual"),
  prepTime: z.number().int().min(0).max(10000).nullable().optional(),
  cookTime: z.number().int().min(0).max(10000).nullable().optional(),
  totalTime: z.number().int().min(0).max(10000).nullable().optional(),
  servings: z.number().int().min(1).max(1000).optional().default(4),
  isFavorite: z.number().int().min(0).max(1).optional().default(0),
  ingredients: z.array(ingredientSchema).max(500).optional().default([]),
  instructions: z.array(instructionSchema).max(200).optional().default([]),
  categoryIds: z.array(z.string().uuid()).max(50).optional().default([]),
});

export const updateRecipeSchema = createRecipeSchema.partial().omit({ categoryIds: undefined }).extend({
  categoryIds: z.array(z.string()).max(50).optional(),
});

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#6366f1"),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const createMealPlanSchema = z.object({
  name: z.string().min(1).max(200),
});

export const addRecipeToMealPlanSchema = z.object({
  recipeId: z.string().min(1),
  servingsOverride: z.number().int().min(1).max(1000).nullable().optional(),
});

export const updateMealPlanSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  removeRecipeEntryId: z.string().optional(),
  updateRecipeEntryId: z.string().optional(),
  servingsOverride: z.number().int().min(1).max(1000).nullable().optional(),
});

export const importUrlSchema = z.object({
  url: z.string().url().max(2000),
});

export const loginSchema = z.object({
  password: z.string().min(1).max(500),
});
