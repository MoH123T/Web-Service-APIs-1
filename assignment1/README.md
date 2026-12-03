## Group members

| Mohammad Hmaid | 1230302 |
| Yehya Salem | 1222545 |

# Meal Planner

Meal Planner helps you find a recipe using an ingredient you already have, check off ingredients in the recipe, and plan meals for the week. Search starts empty and ingredient suggestions are optional. Each planned meal shows how many ingredients you have, with an option to add them all to your checklist at once.
Meals can be added, moved, or edited on today’s date and future dates in the device’s local time. Meals on past dates stay visible in the plan for reference.

# Tech Used

The app uses HTML, CSS, JavaScript, React, and Vite. 
The browser saves the plan and ingredient checklists in `localStorage`.




## Run locally

Use Node.js 22.12 or newer and npm. From the repository root in PowerShell, run the following commands.

```powershell
cd assignment1 OR cd previousDirectory -> cd assignment1 
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Open the address Vite shows. Use `npm run build` to create a production build. The `.env.local` file is ignored by Git. It uses TheMealDB’s public educational key. Vite exposes `VITE_` variables in the browser, so only use those variables for public settings.

## API

[TheMealDB](https://www.themealdb.com/api.php) provides ingredients, recipe search results, and full recipe details. It is listed in the [Public APIs catalog](https://github.com/public-apis/public-apis#food--drink). Its free API filters recipes by one main ingredient per request.

## Part 1 REST demo

1. TheMealDB supplies recipe data. The scenario is finding dinner from chicken breast, checking what else the recipe needs, and adding the meal to the week.
2. In Postman, send `GET https://www.themealdb.com/api/json/v1/1/filter.php?i=chicken_breast`. The base URL is `https://www.themealdb.com`. The API path prefix is `/api/json/v1/1/`, with `1` as the public educational key. The `i` parameter selects the ingredient for the filter. Point out that GET reads data and the response lists meal IDs, names, and thumbnails.
3. Find the ID `52850` for Chicken Couscous and send `GET https://www.themealdb.com/api/json/v1/1/lookup.php?i=52850`. On the lookup endpoint, `i` is a meal ID. Show `Content-Type: application/json`, the recipe instructions, and the fields pairing ingredient names with measurements. Compare the search summaries with this detailed JSON record.
4. In Meal Planner, search for chicken breast, open Chicken Couscous, check ingredients you already have, and add it to a date. Open Weekly Plan and reload to demonstrate that the browser saved the choice.

