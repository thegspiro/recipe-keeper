# RecipeKeeper

A self-hosted personal recipe collection app. Import recipes from URLs, enter them manually, organize with categories, scale servings, generate grocery lists, create meal plans, and share recipes with friends.

Built with Next.js, TypeScript, SQLite, and Tailwind CSS. Runs as a single Docker container with no external dependencies.

## Features

- **Recipe Import** — Paste a URL, the app scrapes title, ingredients, instructions, image, and timing from structured data (JSON-LD/schema.org)
- **Manual Entry** — Full form with ingredient grouping ("For the sauce", "For the crust")
- **Categories** — Color-coded tags for organizing recipes
- **Serving Scaling** — Adjust servings and all ingredient amounts scale accordingly
- **Cooking Timers** — Start countdown timers from prep/cook times with browser notifications
- **Grocery List** — Smart ingredient combining across multiple recipes with persistent checkmarks
- **Meal Plans** — Group recipes with per-recipe serving overrides; generate combined grocery lists
- **Recipe Sharing** — Public links for sharing with friends (no login required)
- **Favorites & Notes** — Star your go-to recipes; add personal cooking notes
- **Print View** — Clean print layout for recipes and grocery lists
- **Password Auth** — Simple password gate for personal/family use
- **Mobile Friendly** — Designed for phone use at the grocery store and while cooking

## Quick Start (Docker)

```bash
docker-compose up -d
```

Then open `http://localhost:7080` and log in with the password `changeme`.

### docker-compose.yml

```yaml
services:
  recipe-keeper:
    build: .
    container_name: recipe-keeper
    restart: unless-stopped
    ports:
      - "7080:3000"
    volumes:
      - recipe-data:/app/data
    environment:
      - APP_PASSWORD=your-secure-password
      - DATA_DIR=/app/data

volumes:
  recipe-data:
```

## Unraid

An Unraid Community Applications template is included (`unraid-template.xml`). Configure:

| Setting | Value |
|---------|-------|
| Web UI Port | 7080 (or your preference) |
| App Password | Your secure password |
| Data Path | `/mnt/user/appdata/recipe-keeper` mapped to `/app/data` |

## Configuration

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `APP_PASSWORD` | `changeme` | Login password |
| `DATA_DIR` | `./data` | SQLite database storage directory |

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app creates a SQLite database in `./data/` automatically.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — Tech stack, directory structure, database schema, data flows
- [API Reference](docs/API-REFERENCE.md) — All REST endpoints with request/response examples
- [User Guide](docs/USER-GUIDE.md) — Feature walkthrough with screenshot placeholders
- [Changelog](docs/CHANGELOG.md) — Version history

## Tech Stack

- **Next.js 16** — Full-stack React framework (App Router)
- **TypeScript** — Type safety
- **Tailwind CSS 4** — Utility-first styling
- **SQLite** via `better-sqlite3` — Embedded database
- **Drizzle ORM** — Type-safe database queries
- **Zod** — Request validation
- **Cheerio** — HTML scraping for recipe import

## Backup

All data lives in a single SQLite file. To back up:

```bash
cp /path/to/data/recipes.db ~/backups/recipes-$(date +%Y%m%d).db
```

## License

MIT
