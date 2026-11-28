# TastyBite — find it, plan it, cook it

![TastyBite home page](preview.webp)

**Live:** https://albinademaj.github.io/TastyBite/

TastyBite is a cooking companion built on [TheMealDB](https://www.themealdb.com), a free database of real recipes with photos, ingredients, methods and videos. The first version was a multi-page jQuery site that listed search results. It has been rebuilt as a complete app that helps you decide what to cook, plan the week, shop for it and cook step by step.

Your saved recipes, notes, plans and shopping list are stored in the browser (`localStorage`), so the app works on GitHub Pages with no account.

## Features

- **Search with combined filters:** dish name, category, cuisine and main ingredient together. TheMealDB filters one thing per request, so each filter is fetched separately and the results are intersected. Filters live in the URL.
- **"What's in my fridge?":** pick up to eight ingredients and get recipes ranked by how many of them they use, with an option to require all of them.
- **Recipe page:**
  - **Serving scaler** that reads real-world measures ("1 1/2 cups", "200g", "½ tsp", "2 cloves") and shows tidy kitchen fractions ("¾ cup" × 2 = "1 ½ cups").
  - Ingredients you can tick off, with the missing ones going to the shopping list.
  - Free-text instructions split into numbered steps you can mark as done.
  - **One-tap timers** detected in the text ("simmer for 10–12 minutes"). They keep running in a dock with an alarm.
  - Embedded video, personal rating, private notes, "I cooked this" history, print and share.
- **Cook mode:** a full-screen, step-by-step view with large type, arrow-key navigation, an ingredient side panel, timers and the Screen Wake Lock API so the screen stays on.
- **Meal planner:** a week of breakfast, lunch and dinner. Choose from saved, recent or searched recipes, or hit "Surprise me". Then **build the shopping list** for the whole week, scaled to the number of people.
- **Shopping list:** grouped by supermarket aisle, tick items off, add your own, copy as text or print.
- **Your own recipes:** write family recipes with a photo (resized in the browser), ingredients and steps. They work with search, cook mode, timers, the planner and the list.
- **Kitchen tools:** cups ↔ grams per ingredient, °C ↔ °F with gas marks, ingredient swaps and tips.
- API responses are cached for a day, the app shows loading skeletons, failures can be retried, and photos load in the right size for each place.

## Tech

React 19 · Vite · Tailwind CSS · React Router (hash routing for GitHub Pages) · Framer Motion · Lucide icons · TheMealDB API · Web Audio, Wake Lock, Web Share and Clipboard APIs

## Project layout

```
app/              source code (Vite project)
  src/lib/api.js      TheMealDB client with caching and normalising
  src/lib/kitchen.js  measure parsing and scaling, steps, timers, aisles, conversions
  src/store/          saved recipes, notes, plan, shopping list, own recipes
  src/pages/          Home, Explore, Recipe (+ cook mode), Fridge, Planner, ShoppingList, Saved, Create, Tools
assets/ index.html 404.html   built site, served by GitHub Pages
```

## Run it locally

```bash
npm run setup     # install dependencies in app/
npm run dev       # http://localhost:5173
npm run build     # rebuild the site into the repository root
```

Recipes, photos and videos © their creators via TheMealDB. Built by [Albina Demaj](https://github.com/AlbinaDemaj).
