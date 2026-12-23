# KartaHisob

Personal card tracker with **UZS** as the default currency. This app uses Next.js (App Router), TypeScript, Tailwind CSS, Prisma, and an installable PWA shell.

Cards store only a label, type (`HUMO`, `UZCARD`, `VISA`, `CASH`), last 4 digits, initial balance, running balance, and created date. Full card numbers, CVV, and bank PINs are never saved. The optional app lock stores only a salted PIN hash in the browser.

## Local run (SQLite)

Local development keeps SQLite so you can work without a Postgres server.

```bash
npm install
copy .env.example .env
npx prisma migrate dev
npx prisma db seed
npm run dev
```

On macOS or Linux, use `cp .env.example .env` instead of `copy`.

Keep `DATABASE_URL="file:./prisma/dev.db"` in `.env` for local SQLite. Prisma then uses `prisma/schema.sqlite.prisma` and `prisma/migrations-sqlite`.

Open [http://localhost:3000](http://localhost:3000), [http://localhost:3000/cards](http://localhost:3000/cards), [http://localhost:3000/transactions](http://localhost:3000/transactions), and [http://localhost:3000/settings](http://localhost:3000/settings).

## Production database (PostgreSQL)

Render uses PostgreSQL. When `DATABASE_URL` starts with `postgres://` or `postgresql://`, Prisma uses `prisma/schema.prisma` and `prisma/migrations`.

Do not point the Render service at a SQLite file. Render disks are ephemeral, and this app is deployed as a Node web service.

## Useful commands

```bash
npm run dev          # start the app
npm run db:migrate   # apply Prisma migrations
npm run db:seed      # load the 2 sample cards
npm run db:seed:history # replace data with 14 months of transactions
npm run db:reset     # wipe the database and restore sample data
npm run db:studio    # browse the current database in Prisma Studio
npm test             # run SMS parser and PIN hashing tests
```

You can also reset sample data from the **Ma'lumotni tiklash** button on `/cards`.

## What is included

- Prisma models: `Card`, `Transaction`, `MonthlyBudget`
- Mobile-first layout with a bottom navigation bar and a **+** button for a new transaction
- `/cards` page with create, edit, delete, and an active card switcher
- `/transactions` ledger with quick input (`-15000 tushlik`, `+500000 oylik`), a manual form, filters, search, and CSV export
- Card balances update atomically when a transaction is created, edited, or deleted
- Dashboard with today's income and expense, budget and income ratios, month-to-date spend, and year-over-year comparison
- `npm run db:seed:history` or the dashboard **14 oylik namuna** button loads enough history to test YoY
- `/transactions` has an **SMS qoralama** modal: paste Humo or Uzcard text, review the draft, then click **Tasdiqlash va saqlash** to save
- Optional client-side PIN lock on `/settings`. The PIN is salted and hashed in local storage. Real bank SMS auto-reading requires a native Android companion app
- Installable PWA: `public/manifest.json`, service worker, and home-screen icons

## GitHub

This folder is not a git repository yet. After you create an empty GitHub repository, run:

```bash
git init
git add .
git commit -m "Prepare KartaHisob for Render and PWA install"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/kartahisob.git
git push -u origin main
```

Replace `YOUR_GITHUB_USERNAME` and the repository name with your GitHub values. `.env`, `node_modules`, `.next`, and local `*.db` files stay untracked.

## Render

Blueprint:

1. Push this repository to GitHub.
2. In Render, choose **New > Blueprint**.
3. Select the GitHub repository. Render reads `render.yaml`.
4. Apply the blueprint. It creates a free PostgreSQL database and a Node web service.
5. Wait until the first deploy is live, then open the `https://kartahisob-xxxx.onrender.com` URL.

Dashboard alternative, if you do not use the blueprint:

1. Create a Render PostgreSQL database named `kartahisob-db`.
2. Create a **Web Service** from the GitHub repo.
3. Runtime: **Node**.
4. Build command: `npm install && npx prisma generate && npm run build`
5. Start command: `npx prisma migrate deploy && npm run start`
6. Add environment variable `DATABASE_URL` from the database connection string.
7. Add `NODE_ENV=production`.
8. Deploy.

The first deploy creates empty tables. To load the two sample cards, open the Render web service **Shell** and run:

```bash
npx prisma db seed
```

### Render environment variables

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Internal PostgreSQL connection string from the Render database |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` (optional, also set in `render.yaml`) |

No other secrets are required. Do not add card numbers, CVV, or PINs as environment variables.

### Live checklist

- `https://YOUR-SERVICE.onrender.com` loads the dashboard without a 500 error
- `/cards`, `/transactions`, and `/settings` open
- `/manifest.json` returns JSON with `"name": "KartaHisob"` and `"display": "standalone"`
- `/sw.js` returns JavaScript
- `/icons/icon-192.png` and `/icons/icon-512.png` load
- Creating a card stores only last 4 digits
- Adding an income or expense updates the card balance
- Android Chrome shows **Install app** / **Add to Home screen**
- iPhone Safari can use **Share > Add to Home Screen**

## Install on a phone

KartaHisob is a hosted web app. Open the Render HTTPS URL, then add it to the home screen.

**Android Chrome**

1. Open the KartaHisob URL in Chrome.
2. Tap the three-dot menu.
3. Tap **Install app** or **Add to Home screen**.
4. Confirm. The icon appears on the home screen.

**iPhone Safari**

1. Open the KartaHisob URL in Safari.
2. Tap the Share button.
3. Tap **Add to Home Screen**.
4. Tap **Add**.
