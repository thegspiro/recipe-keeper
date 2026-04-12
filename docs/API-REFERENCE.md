# RecipeKeeper API Reference

All API endpoints are prefixed with `/api/`. All authenticated endpoints require a valid `rk_session` cookie.

## Authentication

### POST /api/auth
Login with password.

**Body:**
```json
{ "password": "your-password" }
```

**Response:** `200 { "success": true }` — Sets `rk_session` cookie
**Errors:** `401` invalid password, `429` rate limited (10 attempts / 15min)

### DELETE /api/auth
Logout — clears session cookie.

---

## Recipes

### GET /api/recipes
List recipes with optional filtering and pagination.

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| search | string | — | Filter by title (LIKE match) |
| category | string | — | Filter by category slug |
| favorites | "1" | — | Only return favorited recipes |
| page | number | 1 | Page number |
| limit | number | 50 | Items per page (max 100) |

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Pasta Carbonara",
      "description": "Classic Roman pasta",
      "notes": "I prefer guanciale over pancetta",
      "ingredients": [{ "amount": "1", "unit": "lb", "name": "spaghetti", "group": "" }],
      "instructions": [{ "step": 1, "text": "Boil water..." }],
      "imageUrl": "https://...",
      "sourceUrl": "https://...",
      "sourceType": "url",
      "prepTime": 10,
      "cookTime": 20,
      "totalTime": 30,
      "servings": 4,
      "isFavorite": 1,
      "shareId": "abc12345",
      "createdAt": "2026-04-12T10:00:00.000Z",
      "updatedAt": "2026-04-12T10:00:00.000Z",
      "categories": [{ "id": "uuid", "name": "Dinner", "slug": "dinner", "color": "#059669" }]
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 50,
  "totalPages": 1
}
```

### POST /api/recipes
Create a new recipe.

**Body (validated with Zod):**
```json
{
  "title": "Recipe Name",          // required, max 200 chars
  "description": "Optional desc",  // max 5000 chars
  "notes": "Personal notes",       // max 5000 chars
  "imageUrl": "https://...",       // valid URL or empty string
  "sourceUrl": "https://...",      // valid URL or empty string
  "sourceType": "manual",          // "manual" | "url"
  "prepTime": 15,                  // minutes, 0-10000
  "cookTime": 30,                  // minutes, 0-10000
  "totalTime": 45,                 // minutes, 0-10000
  "servings": 4,                   // 1-1000
  "isFavorite": 0,                 // 0 | 1
  "ingredients": [
    { "amount": "2", "unit": "cups", "name": "flour", "group": "For the dough" }
  ],
  "instructions": [
    { "step": 1, "text": "Mix the dry ingredients" }
  ],
  "categoryIds": ["uuid1", "uuid2"]
}
```

**Response:** `201` with created recipe object

### GET /api/recipes/[id]
Get a single recipe with its categories.

### PUT /api/recipes/[id]
Partial update — only include fields you want to change.

Example (toggle favorite only):
```json
{ "isFavorite": 1 }
```

Example (update notes only):
```json
{ "notes": "Added more garlic this time" }
```

### DELETE /api/recipes/[id]
Delete recipe and all category associations.

### POST /api/recipes/[id]/share
Generate a share link. Returns existing share ID if already shared.

**Response:** `200 { "shareId": "abc12345" }`

### DELETE /api/recipes/[id]/share
Remove the share link (makes recipe private again).

### POST /api/recipes/import
Scrape a recipe from a URL.

**Body:**
```json
{ "url": "https://www.allrecipes.com/recipe/..." }
```

**Response:** `200` with scraped recipe data (same shape as recipe object minus id/dates)
**Errors:** `400` invalid URL, `422` scraping failed

---

## Categories

### GET /api/categories
List all categories with recipe counts.

**Response:**
```json
[
  { "id": "uuid", "name": "Dinner", "slug": "dinner", "color": "#059669", "createdAt": "...", "recipeCount": 12 }
]
```

### POST /api/categories
Create a category.

**Body:**
```json
{
  "name": "Dinner",           // required, max 100 chars
  "color": "#059669"          // hex color, default #6366f1
}
```

### PUT /api/categories/[id]
Update name and/or color.

### DELETE /api/categories/[id]
Delete category (does not delete recipes).

---

## Meal Plans

### GET /api/meal-plans
List all meal plans with their recipes and ingredients.

### POST /api/meal-plans
Create a meal plan.

**Body:**
```json
{ "name": "This Week" }
```

### GET /api/meal-plans/[id]
Get a single meal plan with recipes.

### POST /api/meal-plans/[id]
Add a recipe to the meal plan.

**Body:**
```json
{
  "recipeId": "uuid",
  "servingsOverride": 6       // optional, overrides recipe default servings
}
```

### PUT /api/meal-plans/[id]
Update plan name, remove recipe entry, or update serving override.

**Body (one of):**
```json
{ "name": "New Plan Name" }
```
```json
{ "removeRecipeEntryId": "entry-uuid" }
```
```json
{ "updateRecipeEntryId": "entry-uuid", "servingsOverride": 8 }
```

### DELETE /api/meal-plans/[id]
Delete the meal plan and all its recipe entries.

---

## Public Sharing

### GET /api/share/[shareId]
**No authentication required.**

Returns public recipe data (title, description, ingredients, instructions, image, source URL, times, servings). Does not include notes, favorites, or internal IDs.
