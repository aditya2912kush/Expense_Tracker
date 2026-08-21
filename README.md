# Ledgerly — Expense Tracker with AI Insights

A full-stack personal finance app: log expenses manually or by scanning a
receipt, get automatic ML categorization, see monthly/yearly dashboards, and
get an AI-driven forecast of next month's spend with budget-overrun alerts.
Data is stored in MongoDB so it syncs across every device you log into.

## How this maps to the project brief

| Objective | Implementation |
|---|---|
| Log expenses manually or via receipt OCR | `POST /api/expenses` (manual) and `POST /api/receipts/upload` (OCR) — see `backend/ocr/receiptParser.js` |
| ML-based auto-categorization | Multinomial Naive Bayes classifier, `backend/ml/naiveBayesClassifier.js`, trained on `backend/ml/trainingData.js` + real user corrections |
| AI monthly forecast + savings recommendations | Least-squares trend regression per category, `backend/ml/forecast.js` |
| Cloud sync via MongoDB user profiles | Mongoose models `User` and `Expense`, JWT-authenticated per-user data in MongoDB Atlas |
| Monthly/yearly dashboards with charts | `frontend/src/pages/Dashboard.jsx` (Recharts pie + bar charts) |
| Receipt scanner extracting merchant/date/amount | `backend/ocr/receiptParser.js` using Tesseract.js + regex parsing |

## Tech stack

- **Backend**: Node.js, Express, MongoDB + Mongoose, JWT auth, Multer (file
  uploads), Tesseract.js (OCR). A hand-written Naive Bayes classifier and a
  linear-regression forecaster — no external ML/AI API needed.
- **Frontend**: React 18 + Vite, React Router, Recharts, Axios. Responsive,
  mobile-friendly layout.

## Project structure

```
expense-tracker/
  backend/
    config/db.js            MongoDB connection
    models/                 User, Expense (Mongoose schemas) 
    middleware/auth.js       JWT auth guard
    ml/
      trainingData.js       Seed labeled examples for the classifier
      naiveBayesClassifier.js  The classifier algorithm itself
      classifierService.js  Trains the singleton model on seed + real data
      forecast.js            Monthly aggregation + trend forecasting
    ocr/receiptParser.js     Tesseract.js OCR + merchant/date/amount extraction
    routes/                 auth, expenses, receipts, dashboard, forecast
    server.js                App entrypoint
  frontend/
    src/
      api/api.js             Axios client + all API calls
      context/AuthContext.jsx
      pages/                 Login, Register, Dashboard, AddExpense,
                              Transactions, Forecast, Settings
      components/            Navbar, ReceiptUpload
      styles/theme.css        Design system (dark "ledger" theme)
```

## Prerequisites

- Node.js 18+ and npm
- A MongoDB database — either:
  - **MongoDB Atlas** (free tier is enough): create a cluster at
    https://www.mongodb.com/cloud/atlas, add a database user, allow your IP,
    and copy the connection string, or
  - A local MongoDB instance (`mongodb://127.0.0.1:27017/expense_tracker`)

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:

```
MONGO_URI=mongodb+srv://<user>:<password>@yourcluster.mongodb.net/expense_tracker
JWT_SECRET=some-long-random-string
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Run it:

```bash
npm run dev      # with nodemon, auto-restarts on changes
# or
npm start
```

You should see:
```
MongoDB connected: expense_tracker
Classifier trained on 80 seed examples + 0 real user examples
API server running on http://localhost:5000
```

### 2. Frontend

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env   # defaults to http://localhost:5000/api, edit if needed
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`).

### 3. Try it out

1. Register an account (this creates a MongoDB user document).
2. Add an expense manually — start typing a merchant name (e.g. "Starbucks")
   and watch the ML category suggestion appear live.
3. Go to **Add expense → Scan receipt**, upload a photo of a receipt. OCR
   extracts the merchant, date, and amount; the classifier suggests a
   category. Review and save.
4. Check **Dashboard** for the monthly/yearly category breakdown and trend
   charts.
5. Set a few budgets under **Budgets**, then log a couple of months of
   backdated expenses (edit the date field) so the **AI forecast** page has
   enough history to project a trend and flag any overruns.
6. On **Transactions**, click any category pill to correct it — this
   retrains the classifier on your correction immediately.

## Notes on the ML approach

- The **categorizer** is a real Multinomial Naive Bayes model (bag-of-words,
  Laplace smoothing) — not a hardcoded keyword lookup. It starts from a
  seed dataset of labeled spending examples and re-trains itself whenever a
  user corrects a prediction, so given enough data it will start reflecting
  each user's actual spending vocabulary. This keeps everything in one
  Node.js process — no separate Python service or external API key required.
- The **forecast** uses ordinary least-squares linear regression on monthly
  totals (overall and per category) to project next month's spend. This is
  intentionally simple and explainable: with only a handful of months of
  history per user, a heavier time-series model would overfit. Budget
  overruns are flagged when the projected category spend exceeds the
  user-set monthly limit.

## Deploying

- **Backend**: deploy to any Node host (Render, Railway, Fly.io, an EC2
  box, etc.) and point `MONGO_URI` at your Atlas cluster.
- **Frontend**: `npm run build` produces a static `dist/` folder you can
  host on Vercel, Netlify, or any static host — just set `VITE_API_URL` to
  your deployed backend's URL.
- Receipt images are currently stored on local disk under
  `backend/uploads/` and served via `/uploads`. For a production
  multi-server deployment, swap this for S3/Cloud Storage (the
  `receiptImagePath` field in the `Expense` model is just a URL, so this is
  a small change in `routes/receiptRoutes.js`).

## Known limitations (good "future work" talking points)

- The classifier's seed dataset is generic; accuracy on unusual merchants
  improves over time as you correct categories, but starts as a best guess.
- OCR accuracy depends on photo quality — printed receipts work best; low
  light or crumpled receipts may need manual correction of extracted
  fields (the form is always editable before saving).
- The forecast needs at least 2 months of history to produce a trend; with
  1 month it shows a message instead of a guess.
