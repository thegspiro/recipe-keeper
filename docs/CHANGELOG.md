# Changelog

## [0.2.0] - 2026-04-12

### Added
- **Favorites**: Heart toggle on recipe cards and detail view; filter recipes by favorites
- **Personal Notes**: Add/edit cooking notes per recipe (shown in amber callout on detail page)
- **Recipe Duplication**: "Duplicate" button creates a copy with "(Copy)" suffix
- **Ingredient Grouping**: Group ingredients by section (e.g., "For the sauce", "For the crust")
- **Cooking Timers**: Tap prep/cook time to start countdown timer with browser notifications
- **Print View**: Print-friendly layout for recipes and grocery lists (hides nav, timer, modals)
- **Smart Grocery List**: Ingredient normalization (depluralize, unit aliases), numeric amount summing, persistent checkmarks via localStorage, search filtering
- **Meal Plan Serving Overrides**: Set custom serving count per recipe in a meal plan; grocery list respects overrides
- **Pagination**: Recipe list API supports `page` and `limit` params; UI shows prev/next pagination
- **Error Handling**: All pages show retry-able error messages on API failure
- **Input Validation**: Zod schemas on all API endpoints (max lengths, type checks, URL validation)
- **Rate Limiting**: Login endpoint limited to 10 attempts per 15 minutes per IP
- **Scraper Hardening**: 15s timeout, 5MB size limit, content-type verification, protocol whitelist
- **Unraid Support**: Community Applications XML template, non-standard port (7080)
- **Mobile UX**: Larger touch targets (py-3 inputs), stacked ingredient layout on small screens, search on grocery list

### Changed
- Docker port changed from 3000 to 7080 (external)
- Database initialization wrapped in transaction for concurrent build worker safety
- SQLite `busy_timeout` increased to 10 seconds
- Recipe cards show 2-line titles (was 1-line) for better readability
- Ingredient form includes optional "group" field

### Fixed
- Database migration now safely adds columns to existing databases on upgrade
- Scraper handles ingredient ranges ("1-2 cups") and parenthetical notes ("1 can (15 oz)")
- Grocery list correctly combines "tomato" and "tomatoes" as the same item

## [0.1.0] - 2026-04-12

### Added
- Initial release
- Recipe import from URLs (JSON-LD/schema.org scraping)
- Manual recipe entry and editing
- Category management with color-coded tags
- Serving size scaling on recipe detail view
- Per-recipe and meal plan grocery lists
- Public recipe sharing via unique links
- Simple password authentication with cookie sessions
- SQLite database (zero external dependencies)
- Mobile-friendly responsive UI
- Docker/docker-compose setup for Unraid deployment
