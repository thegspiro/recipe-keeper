import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DATA_DIR = process.env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "data");

type Db = BetterSQLite3Database<typeof schema>;

let instance: Db | undefined;

// Opened on first use rather than at import, so `next build` (which loads
// route modules in parallel workers) never touches the database.
export function getDb(): Db {
  if (!instance) instance = open();
  return instance;
}

function open(): Db {
  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const dbPath = path.join(DATA_DIR, "recipes.db");
  const sqlite = new Database(dbPath);

  // Set pragmas before any writes — busy_timeout first for concurrency
  sqlite.pragma("busy_timeout = 10000");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  // Create tables in a single transaction to avoid lock contention
  sqlite.transaction(() => {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS recipes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        notes TEXT,
        ingredients TEXT NOT NULL DEFAULT '[]',
        instructions TEXT NOT NULL DEFAULT '[]',
        image_url TEXT,
        source_url TEXT,
        source_type TEXT NOT NULL DEFAULT 'manual',
        prep_time INTEGER,
        cook_time INTEGER,
        total_time INTEGER,
        servings INTEGER DEFAULT 4,
        is_favorite INTEGER DEFAULT 0,
        share_id TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        color TEXT NOT NULL DEFAULT '#6366f1',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS recipe_categories (
        recipe_id TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
        category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        PRIMARY KEY (recipe_id, category_id)
      );

      CREATE TABLE IF NOT EXISTS meal_plans (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS meal_plan_recipes (
        id TEXT PRIMARY KEY,
        meal_plan_id TEXT NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
        recipe_id TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
        servings_override INTEGER
      );

      CREATE INDEX IF NOT EXISTS idx_recipes_share_id ON recipes(share_id);
      CREATE INDEX IF NOT EXISTS idx_recipes_created_at ON recipes(created_at);
      CREATE INDEX IF NOT EXISTS idx_recipes_favorite ON recipes(is_favorite);
      CREATE INDEX IF NOT EXISTS idx_recipe_categories_recipe ON recipe_categories(recipe_id);
      CREATE INDEX IF NOT EXISTS idx_recipe_categories_category ON recipe_categories(category_id);
      CREATE INDEX IF NOT EXISTS idx_meal_plan_recipes_plan ON meal_plan_recipes(meal_plan_id);
    `);

    // Run migrations for existing databases
    const columns = sqlite.prepare("PRAGMA table_info(recipes)").all() as { name: string }[];
    const colNames = columns.map((c) => c.name);
    if (!colNames.includes("notes")) {
      sqlite.exec("ALTER TABLE recipes ADD COLUMN notes TEXT");
    }
    if (!colNames.includes("is_favorite")) {
      sqlite.exec("ALTER TABLE recipes ADD COLUMN is_favorite INTEGER DEFAULT 0");
    }
  }).immediate();

  return drizzle(sqlite, { schema });
}
