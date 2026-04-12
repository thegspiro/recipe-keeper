# RecipeKeeper User Guide

## Getting Started

### Installation (Docker / Unraid)

1. Pull or build the Docker image
2. Set environment variables:
   - `APP_PASSWORD` — your login password (required, change from default!)
   - `DATA_DIR` — path to persistent storage (default: `/app/data`)
3. Mount a volume for `/app/data` to persist your database
4. Access at `http://<your-server>:7080`

### First Login

Navigate to your RecipeKeeper instance. You'll see the login screen.

> [SCREENSHOT NEEDED: Login page with password field and "RecipeKeeper" branding]

Enter the password you configured in `APP_PASSWORD` and click **Sign In**.

---

## Adding Recipes

### Import from URL

1. Click **+ Add Recipe** from the home page or recipe list
2. Choose **Import from URL**
3. Paste the recipe URL and click **Import Recipe**

> [SCREENSHOT NEEDED: URL import screen with a pasted URL]

4. The app scrapes the recipe's title, ingredients, instructions, image, and timing
5. Review and edit the imported data — fix any parsing issues
6. Assign categories if desired
7. Click **Save Recipe**

> [SCREENSHOT NEEDED: Review imported recipe form with pre-filled data]

**Edge cases:**
- Sites that render recipes entirely with JavaScript may not import correctly (the scraper reads static HTML)
- If a site doesn't use JSON-LD structured data, the fallback HTML parser may miss some ingredients
- Very long pages (>5MB) are rejected for safety

### Manual Entry

1. Click **+ Add Recipe** → **Enter Manually**
2. Fill in the recipe details:
   - **Title** (required)
   - **Description** (optional summary)
   - **Image URL** (optional — paste a link to a photo)
   - **Source URL** (optional — link to original recipe/video)
   - **Times** (prep, cook, total in minutes)
   - **Servings** (default: 4)
3. Add ingredients:
   - Each ingredient has Amount, Unit, Name, and optional Group
   - Group is for sections like "For the sauce" or "For the topping"

> [SCREENSHOT NEEDED: Ingredient form showing group field and stacked mobile layout]

4. Add step-by-step instructions
5. Select categories
6. Click **Save Recipe**

---

## Viewing Recipes

### Recipe List

The **Recipes** page shows all your recipes in a card grid.

> [SCREENSHOT NEEDED: Recipe list with cards, search bar, and category filters]

- **Search**: Type in the search bar to filter by title
- **Category filter**: Click a category pill to filter
- **Favorites filter**: Click the heart "Favorites" button to show only favorited recipes
- **Pagination**: Navigate between pages with Prev/Next buttons at the bottom

### Recipe Detail

> [SCREENSHOT NEEDED: Recipe detail page showing image, timers, serving scaler, and ingredient groups]

Features on the detail page:
- **Favorite**: Click the heart icon to toggle favorite status
- **Serving scaler**: Use +/- buttons to scale ingredient amounts (persists across page reloads)
- **Cooking timers**: Click the clock icon next to prep/cook time to start a countdown
- **Ingredient groups**: Ingredients are organized by their group headings
- **Source link**: Click to open the original recipe/video in a new tab

### Actions

- **Edit**: Modify any field
- **Share**: Generate a public link anyone can view without logging in
- **Grocery List**: Jump to a grocery list pre-populated with this recipe's ingredients
- **Duplicate**: Create a copy of this recipe for making variations
- **Print**: Open the browser print dialog with a clean, print-optimized layout
- **Notes**: View/edit personal cooking notes (e.g., "I doubled the garlic and it was great")
- **Delete**: Permanently remove the recipe

> [SCREENSHOT NEEDED: Action bar showing Edit, Share, Grocery List, Duplicate, Print, Notes, Delete buttons]

---

## Cooking Timers

When viewing a recipe, click the clock button next to any time value to start a timer.

> [SCREENSHOT NEEDED: Active cooking timer showing countdown, pause, reset buttons]

- Click play to start, pause to stop
- Reset returns to the original time
- When the timer reaches zero, it pulses red and sends a browser notification (if permission granted)
- Multiple timers can run simultaneously
- Close the timer with the X button

**Edge case:** Browser notifications require permission. The app requests permission when you first open a timer. If denied, timers still work but won't show system notifications.

---

## Categories

Navigate to **Categories** to create and manage recipe categories.

> [SCREENSHOT NEEDED: Categories page with color picker and list of categories with recipe counts]

- Enter a name and pick a color, then click **Add**
- Edit or delete existing categories
- Categories show their recipe count
- Deleting a category does NOT delete any recipes (just removes the association)

---

## Grocery List

### Per-Recipe

From a recipe detail page, click **Grocery List** to view that recipe's ingredients as a shopping list.

### Multi-Recipe

Navigate to **Grocery List** and click **+ Add Recipes** to select multiple recipes.

> [SCREENSHOT NEEDED: Grocery list with multiple recipes selected, combined items with amounts and recipe sources]

Features:
- **Smart combining**: "2 cups flour" from one recipe + "1 cup flour" from another = "3 cups flour"
- **Ingredient normalization**: "tomatoes" and "tomato" are grouped together; units are standardized
- **Persistent checkmarks**: Check off items as you shop — they're saved to your browser and survive page reloads
- **Search**: Filter items by name in long lists
- **Recipe attribution**: Each item shows which recipe(s) it comes from
- **Print**: Click Print for a clean checklist layout
- **Clear checked**: Reset all checkmarks when done shopping

**Edge cases:**
- Ingredients with different units (e.g., "2 cups" + "3 tablespoons") are kept as separate items (no cross-unit conversion)
- Amount ranges ("1-2 cups") are averaged for combining purposes
- Items with no amount are listed without quantities

---

## Meal Plans

Navigate to **Meal Plans** to create weekly or themed meal plans.

> [SCREENSHOT NEEDED: Meal plan with recipes, serving override inputs, and grocery list button]

1. Create a plan with a name (e.g., "This Week's Dinners")
2. Add recipes to the plan
3. **Adjust servings** per recipe — each recipe in the plan has its own serving count
4. Click **Grocery List** to generate a combined shopping list that respects serving overrides

---

## Sharing Recipes

1. Open a recipe and click **Share**
2. A unique link is generated (e.g., `https://your-server.com/share/abc12345`)
3. Copy the link and send to a friend

> [SCREENSHOT NEEDED: Share modal with copy button and share URL]

The shared page shows:
- Recipe title, description, and image
- Ingredients and instructions
- Source URL (link to original recipe/video)
- "Shared via RecipeKeeper" attribution

**No login required** to view shared recipes. This is ideal for sending a recipe to a friend who doesn't have access to your instance.

---

## Settings & Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_PASSWORD` | `changeme` | Login password |
| `DATA_DIR` | `./data` | SQLite database directory |
| `NODE_ENV` | `production` | Environment mode |

### Data Storage

All data is in a single SQLite file at `$DATA_DIR/recipes.db`. To back up:
```bash
cp /path/to/data/recipes.db /path/to/backup/recipes-$(date +%Y%m%d).db
```

### Reverse Proxy

RecipeKeeper works behind Nginx, Traefik, Caddy, or Nginx Proxy Manager. Example Nginx config:
```nginx
server {
    listen 443 ssl;
    server_name recipes.yourdomain.com;

    location / {
        proxy_pass http://localhost:7080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## Troubleshooting

### "Invalid password" on login
- Check that your `APP_PASSWORD` environment variable is set correctly
- Passwords are case-sensitive
- After 10 failed attempts, you're locked out for 15 minutes

### Recipe import returns empty data
- The website may not have JSON-LD structured data
- JavaScript-rendered recipe sites (React/Vue SPAs) won't work
- Try a different URL or enter the recipe manually

### Grocery list checkmarks disappeared
- Checkmarks are stored in your browser's localStorage
- Clearing browser data or using a different browser/device will reset them
- Checkmarks are per-browser, not synced across devices

### Database errors after upgrade
- The app auto-migrates the database on startup (adds new columns)
- If you see "no such column" errors, ensure the container restarted after the upgrade
