# RecipeKeeper Architecture

## Overview

RecipeKeeper is a full-stack Next.js 16 application that runs as a single Node.js process. The frontend (React) and backend (API routes) are co-located and served from the same container. Data is stored in a SQLite database file on disk — no external database server required.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Database | SQLite via `better-sqlite3` |
| ORM | Drizzle ORM |
| Validation | Zod |
| Scraping | Cheerio (HTML parsing) |
| Container | Docker (Alpine-based, standalone output) |

## Directory Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout (HTML shell)
│   ├── globals.css             # Global styles + grocery checkbox
│   ├── login/page.tsx          # Login page (public)
│   ├── share/[shareId]/page.tsx # Public shared recipe view
│   ├── (app)/                  # Authenticated app routes (route group)
│   │   ├── layout.tsx          # App layout with Navbar
│   │   ├── page.tsx            # Home/dashboard
│   │   ├── recipes/
│   │   │   ├── page.tsx        # Recipe list with search/filter/pagination
│   │   │   ├── new/page.tsx    # Add recipe (URL import or manual)
│   │   │   └── [id]/
│   │   │       ├── page.tsx    # Recipe detail (scaling, timer, notes, print)
│   │   │       └── edit/page.tsx # Edit recipe
│   │   ├── categories/page.tsx # Category management
│   │   ├── grocery-list/page.tsx # Grocery list with persistent checkmarks
│   │   └── meal-plans/page.tsx # Meal plan management
│   └── api/
│       ├── auth/route.ts       # POST login, DELETE logout
│       ├── recipes/
│       │   ├── route.ts        # GET list (paginated), POST create
│       │   ├── import/route.ts # POST scrape URL
│       │   └── [id]/
│       │       ├── route.ts    # GET/PUT/DELETE single recipe
│       │       └── share/route.ts # POST create share link, DELETE remove
│       ├── categories/
│       │   ├── route.ts        # GET list, POST create
│       │   └── [id]/route.ts   # PUT update, DELETE remove
│       ├── meal-plans/
│       │   ├── route.ts        # GET list, POST create
│       │   └── [id]/route.ts   # GET/POST/PUT/DELETE meal plan operations
│       └── share/
│           └── [shareId]/route.ts # GET public recipe data (no auth)
├── components/
│   ├── Navbar.tsx              # Navigation bar (responsive, mobile hamburger)
│   ├── CookingTimer.tsx        # Countdown timer with notifications
│   └── ErrorBoundary.tsx       # Error display + retry component
└── lib/
    ├── auth.ts                 # Password verification, session cookies
    ├── rate-limit.ts           # In-memory rate limiter for login
    ├── validation.ts           # Zod schemas for all API inputs
    ├── scraper.ts              # Recipe URL scraper (JSON-LD + HTML fallback)
    ├── grocery-utils.ts        # Ingredient normalization + smart combining
    └── db/
        ├── index.ts            # Database connection + table creation + migrations
        └── schema.ts           # Drizzle ORM schema definitions
```

## Database Schema

### `recipes`
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PK | UUID |
| title | TEXT NOT NULL | Recipe name (max 200 chars) |
| description | TEXT | Brief description (max 5000 chars) |
| notes | TEXT | Personal cooking notes |
| ingredients | TEXT | JSON array of `{ amount, unit, name, group? }` |
| instructions | TEXT | JSON array of `{ step, text }` |
| image_url | TEXT | URL to recipe image |
| source_url | TEXT | Original recipe URL |
| source_type | TEXT | "manual" or "url" |
| prep_time | INTEGER | Minutes |
| cook_time | INTEGER | Minutes |
| total_time | INTEGER | Minutes |
| servings | INTEGER | Default serving count |
| is_favorite | INTEGER | 0 or 1 |
| share_id | TEXT UNIQUE | Short ID for public sharing |
| created_at | TEXT | ISO datetime |
| updated_at | TEXT | ISO datetime |

### `categories`
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PK | UUID |
| name | TEXT UNIQUE | Category name |
| slug | TEXT UNIQUE | URL-safe slug |
| color | TEXT | Hex color code (e.g., #059669) |
| created_at | TEXT | ISO datetime |

### `recipe_categories`
| Column | Type | Description |
|--------|------|-------------|
| recipe_id | TEXT FK | References recipes.id (CASCADE) |
| category_id | TEXT FK | References categories.id (CASCADE) |

### `meal_plans`
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PK | UUID |
| name | TEXT | Plan name |
| created_at | TEXT | ISO datetime |

### `meal_plan_recipes`
| Column | Type | Description |
|--------|------|-------------|
| id | TEXT PK | UUID |
| meal_plan_id | TEXT FK | References meal_plans.id (CASCADE) |
| recipe_id | TEXT FK | References recipes.id (CASCADE) |
| servings_override | INTEGER | Custom serving count for this plan entry |

## Authentication Flow

1. User visits any authenticated route
2. Middleware (`src/middleware.ts`) checks `rk_session` cookie
3. Cookie value must match `SHA-256(APP_PASSWORD)`
4. If invalid/missing → redirect to `/login?redirect=<path>`
5. Login page POSTs password to `/api/auth`
6. Rate limiter checks IP (10 attempts per 15 minutes)
7. If password matches `APP_PASSWORD` env var → set cookie, redirect

**Public routes** (no auth required):
- `/login`
- `/share/*`
- `/api/auth`
- `/api/share/*`

## API Routes

### Recipes
- `GET /api/recipes?search=&category=&favorites=1&page=1&limit=50`
  - Returns `{ data: Recipe[], total, page, limit, totalPages }`
- `POST /api/recipes` — Create recipe (validated with Zod)
- `GET /api/recipes/[id]` — Get single recipe with categories
- `PUT /api/recipes/[id]` — Update recipe fields (partial update)
- `DELETE /api/recipes/[id]` — Delete recipe (cascades to recipe_categories)
- `POST /api/recipes/[id]/share` — Generate or return existing share link
- `DELETE /api/recipes/[id]/share` — Remove share link
- `POST /api/recipes/import` — Scrape recipe from URL

### Categories
- `GET /api/categories` — List all with recipe counts
- `POST /api/categories` — Create category
- `PUT /api/categories/[id]` — Update name/color
- `DELETE /api/categories/[id]` — Delete (cascades from recipe_categories)

### Meal Plans
- `GET /api/meal-plans` — List all with recipe details
- `POST /api/meal-plans` — Create plan
- `GET /api/meal-plans/[id]` — Get plan with recipes + ingredients
- `POST /api/meal-plans/[id]` — Add recipe to plan (with optional servings override)
- `PUT /api/meal-plans/[id]` — Update plan name, remove/update recipe entries
- `DELETE /api/meal-plans/[id]` — Delete plan

### Sharing
- `GET /api/share/[shareId]` — Public recipe data (no auth)

## Data Flow: Recipe Import

1. User pastes URL on `/recipes/new`
2. Frontend POSTs to `/api/recipes/import`
3. Scraper fetches URL with 15s timeout, 5MB size limit
4. Checks `Content-Type` for HTML
5. Parses HTML with Cheerio
6. Looks for JSON-LD `<script type="application/ld+json">` with `@type: "Recipe"`
7. Falls back to HTML selectors (`[itemprop="recipeIngredient"]`, etc.)
8. Parses ingredients into `{ amount, unit, name }` via regex
9. Returns scraped data to frontend
10. User reviews/edits, then saves (POST `/api/recipes`)

## Data Flow: Grocery List

1. User selects recipes (or arrives from meal plan link)
2. For each recipe, ingredients are extracted with serving multiplier
3. `combineIngredients()` in `grocery-utils.ts`:
   - Normalizes names (depluralize, lowercase, remove articles)
   - Normalizes units (aliases: "tablespoons" → "tbsp")
   - Groups by `normalizedName + normalizedUnit`
   - Sums numeric amounts
4. Checked items persist to `localStorage` under key `rk-grocery-checked`
5. Items display with combined amounts and recipe source attribution

## Edge Cases

- **Scraper**: Sites without JSON-LD fall back to CSS selectors; heavily JS-rendered sites won't work (no headless browser)
- **Ingredient parsing**: Ranges like "1-2 cups" are preserved; unicode fractions (½, ¼) are supported
- **Concurrent DB access**: WAL mode + busy_timeout of 10s handles concurrent reads; writes are serialized by SQLite
- **Session on password change**: Changing `APP_PASSWORD` invalidates all sessions immediately (hash changes)
- **Migration safety**: ALTER TABLE runs inside a transaction; new columns are nullable to avoid breaking existing rows
- **Print view**: Uses CSS `print:hidden` / `print:block` classes; timer and modals hidden in print
