# Unraid Community Applications Submission Checklist

This document outlines the steps needed to get RecipeKeeper listed in the Unraid Community Applications store.

## Prerequisites

### 1. Publish Docker Image to Docker Hub

The image must be publicly pullable from Docker Hub (preferred over ghcr.io).

```bash
# Build the image
docker build -t thegspiro/recipe-keeper:latest .

# Push to Docker Hub
docker login
docker push thegspiro/recipe-keeper:latest
```

You'll need a [Docker Hub account](https://hub.docker.com/) with the username `thegspiro` (or update the template XML to match your actual username).

### 2. Create App Icon

Create a **256x256 or 512x512 PNG** icon with a transparent background.

- Square aspect ratio (required)
- PNG format (required)
- Transparent background (recommended)
- Should be recognizable at small sizes (64x64 in the CA list)
- Suggestion: a cooking pot or recipe book icon in the app's emerald green (#059669)

Name it `recipe-keeper-icon.png`.

### 3. Create Separate Templates Repository

Unraid CA requires templates in a **dedicated GitHub repo**, not your app repo.

1. Create a new GitHub repo: `thegspiro/unraid-templates`
2. Create this folder structure:
   ```
   thegspiro/
     recipe-keeper.xml      # Copy of unraid-template.xml from this repo
     recipe-keeper-icon.png  # Your 256x256+ PNG icon
   ```
3. Push to GitHub

The folder name (`thegspiro/`) **must match your Docker Hub username**.

### 4. Update Template URLs

After creating the templates repo, verify these URLs in the XML resolve correctly:

- `<TemplateURL>` → `https://raw.githubusercontent.com/thegspiro/unraid-templates/main/thegspiro/recipe-keeper.xml`
- `<Icon>` → `https://raw.githubusercontent.com/thegspiro/unraid-templates/main/thegspiro/recipe-keeper-icon.png`

Test both URLs in a browser to confirm they return the raw file content.

### 5. Create Unraid Forum Thread (Recommended)

Create a support thread on the [Unraid Docker Containers forum](https://forums.unraid.net/forum/72-docker-containers/).

Template for the forum post:

```
[b]RecipeKeeper[/b] - Self-hosted Personal Recipe Collection

A self-hosted recipe collection app for importing, organizing, and cooking with your recipes.

[b]Features:[/b]
- Import recipes from URLs (JSON-LD scraping)
- Manual recipe entry with ingredient grouping
- Categories, favorites, personal notes
- Serving size scaling
- Smart grocery lists with persistent checkmarks
- Meal plans with per-recipe serving overrides
- Cooking timers with notifications
- Share recipes via public links
- Print-friendly views
- Simple password auth, SQLite database

[b]Docker Hub:[/b] https://hub.docker.com/r/thegspiro/recipe-keeper
[b]GitHub:[/b] https://github.com/thegspiro/recipe-keeper
[b]Template Repo:[/b] https://github.com/thegspiro/unraid-templates

Default port: 7080
Data path: /mnt/user/appdata/recipe-keeper
```

If you create a forum thread, update the `<Support>` field in the XML to point to it.

## Submission

### Option A: PR to AppFeed (Standard Process)

1. Fork [Squidly271/AppFeed](https://github.com/Squidly271/AppFeed)
2. Add your templates repo URL to the appropriate file
3. Submit a pull request
4. Squidly271 reviews and merges

### Option B: Forum Request (Alternative)

Post in the Unraid forums asking to have your template repo added to the Community Applications feed. Include links to:
- Your templates repo
- Your Docker Hub image
- Your app's GitHub repo

## Verification

After submission is accepted:

1. Open Unraid → Apps → Search "RecipeKeeper"
2. Verify the icon displays correctly
3. Install and confirm:
   - Port mapping works (7080 → 3000)
   - Data persists in `/mnt/user/appdata/recipe-keeper`
   - `APP_PASSWORD` environment variable is respected
   - Web UI is accessible at `http://<unraid-ip>:7080`

## Updating

When releasing new versions:

1. Build and push a new Docker image: `docker push thegspiro/recipe-keeper:latest`
2. Update `<Changes>` in the template XML
3. Push to the templates repo
4. Unraid users will see the update in their Docker tab
