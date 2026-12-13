## Group members

| Mohammad Hmaid | 1230302 |
| Yehya Salem    | 1222545 |

# Meal Planner
<img width="1917" height="1078" alt="Screenshot 2026-12-03 194646" src="https://github.com/user-attachments/assets/87e2de2c-c506-47e6-a19c-771bb611534c" />

Meal Planner helps you find a recipe using an ingredient you already have, check off ingredients in the recipe, and plan meals for the week. Search starts empty and ingredient suggestions are optional. Each planned meal shows how many ingredients you have, with an option to add them all to your checklist at once.
Meals can be added, moved, or edited on today’s date and future dates in the device’s local time. Meals on past dates stay visible in the plan for reference.

# Tech Used

The app uses HTML, CSS, JavaScript, React, and Vite. 
The browser saves the plan and ingredient checklists in `localStorage`.

## API

[TheMealDB](https://www.themealdb.com/api.php) provides ingredients, recipe search results, and full recipe details. It is listed in the [Public APIs catalog](https://github.com/public-apis/public-apis#food--drink). Its free API filters recipes by one main ingredient per request.

MyMemory free api version is used to translate cooking instructions from English to Arabic. [MyMemory Translation API](https://mymemory.translated.net/doc/spec.php)

## Run Instructions

Check if node,npm are installed.

```powershell
node --version
npm --version
```
if not installed , install them from the offical site.

Install Node.js 22.12 or newer using the Windows installer (`.msi`). Keep npm selected in the installer, then open a new PowerShell window. [Download Node.js](https://nodejs.org/en/download)

After verifying they are installed run in order from the root of the repo.

```powershell
cd assignment1
Copy-Item .env.example .env.local
npm ci
npm run dev
```