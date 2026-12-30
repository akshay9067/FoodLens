# FoodLens

FoodLens helps shoppers scan Indian grocery products, understand nutrition per portion, and track purchases in Indian rupees.

**Maintainer:** Akshay · [GitHub](https://github.com/akshay9067)

## Why FoodLens

Nutrition and price details are spread across packaging and purchase history. FoodLens brings barcode lookup, portion-based label analysis, product warnings, and spending history into one responsive web app.

## Features

- Scan a barcode with a camera or enter it manually.
- Look up products from Open Food Facts, with a small built-in Indian product catalogue.
- Enter label details when a product cannot be found.
- Review nutrition for the selected portion, including sugar and allergen warnings.
- Request Gemini-generated product and shopping insights.
- Save INR purchases and review spending trends, budgets, and demo data.
- Use a responsive interface with light and dark themes.

Product nutrition and allergen details depend on the source record or label entry. Check the package for current, authoritative information.

## Screenshots

![FoodLens home page](docs/screenshots/home.png)

![FoodLens combined nutrition and high-sugar alert](docs/screenshots/health-analysis.png)

## Architecture

FoodLens is a Next.js 15 application using the Pages Router.

```text
pages/             Routes, page state, and Next.js API handlers
components/        Scan result, product, insight, and nutrition UI
utils/             Product nutrition, history, API clients, and storage helpers
context/           Theme state
styles/            Global and page-level CSS modules
public/            App icons, manifest assets, and product artwork
```

The browser uses Supabase Auth and database access in hosted mode. A local development mode uses a Next.js API route, SQLite (`.foodlens/accounts.sqlite`), password hashing, and HTTP-only session cookies. Product lookup uses the Open Food Facts API. Gemini calls run through server API routes; API keys are not intended for browser code.

## Technology

- Next.js 15, React 18, and CSS Modules
- Supabase Auth and Postgres for hosted accounts
- Node.js SQLite for local development mode
- Google Gemini for optional generated insights
- Open Food Facts for product lookup
- `html5-qrcode` for camera scanning and Recharts for spending charts

## Requirements

- Node.js 22.5 or newer (local storage uses `node:sqlite`)
- npm
- A modern browser; camera scanning requires camera permission and a secure context (HTTPS or localhost)

## Local development

```bash
git clone https://github.com/akshay9067/FoodLens
cd FoodLens
npm install
Copy-Item .env.example .env.local # PowerShell; use cp on macOS/Linux
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server may select another port if 3000 is occupied.

For a quick read-only walkthrough, open `/profile?demo=1` or `/tracker?demo=1`. Demo purchases are illustrative and remain separate from account data.

### Environment variables

Copy `.env.example` to `.env.local` and set only the values needed for your mode.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_LOCAL_AUTH` | Set `true` for local SQLite accounts, or `false` for hosted Supabase. |
| `GEMINI_API_KEY` | Optional server-side key for Gemini insights. |
| `NEXT_PUBLIC_SUPABASE_URL` | Hosted Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Hosted Supabase public client key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by privileged server operations. Never prefix this with `NEXT_PUBLIC_` or expose it to a browser. |

Restart the development server after changing environment variables. Local SQLite is intended for local development and is not suitable as persistent storage on serverless deployments.

### Hosted Supabase setup

1. Create a Supabase project and configure email/password authentication.
2. Apply the repository's `supabase-inr.sql` migration to the existing project schema.
3. Set the Supabase URL, anon key, and server-only service role key in the deployment environment.
4. Set `NEXT_PUBLIC_LOCAL_AUTH=false` and configure the project’s row-level security policies before using real accounts.

## Checks

```bash
npm run lint
npm run build
```

There is no automated test suite in the supplied repository yet.

## Deployment

Deploy the Next.js app to a Node.js-capable host such as Vercel. Configure hosted Supabase and Gemini environment variables in the host’s secret manager. Do not use the local SQLite auth mode in serverless production. Set `SITE_URL` to the public site origin if the sitemap should use a specific canonical domain.


## Roadmap

- Add automated unit and API tests.
- Add authenticated server-side API tests for hosted Supabase mode.
- Add current screenshots and deployment-specific runbooks.
- Improve catalogue coverage and source freshness for Indian products.

## Maintenance

FoodLens is built by [Akshay](https://github.com/akshay9067).
