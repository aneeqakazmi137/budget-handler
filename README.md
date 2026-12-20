# Budget Handler

A personal finance website for tracking income, expenses, monthly budgets, spending analytics, and savings goals. Local profiles keep each dashboard separate in the browser's SQLite database; no application server is used.

**Live site:** [budget-handler-three.vercel.app](https://budget-handler-three.vercel.app)

---

## Overview

Budget Handler is a single-page application built with plain HTML, CSS, and JavaScript. It needs no build step or application backend. After signing in, users land on the homepage and can open their dashboard from there.

The experience starts on a landing page that explains the product. From there, one click opens the full app, which has six views:

| View | What it does |
| --- | --- |
| Dashboard | Net balance, monthly income and expenses, remaining budget, charts, recent transactions, and savings progress |
| Transactions | Add, edit, delete, search, filter, and sort income and expense records |
| Budget | Set a monthly spending limit and track how much is left |
| Analytics | Category breakdown, income vs expenses, and monthly spending trend |
| Savings Goals | Create goals, add contributions, and follow progress |
| Settings | Currency display, compact numbers, demo data, and data reset |

## Features

- **Landing page** with a hero section, feature highlights, a three-step setup guide, and a privacy note.
- **Transaction management** with amount, category, date, and an optional note.
- **Monthly budget tracking** with progress bar and warnings at 80% and 100% of the limit.
- **Analytics** with period filters, key numbers, and three Chart.js charts. A plain text summary shows if Chart.js is not available.
- **Savings goals** with target amounts, contributions, and completion progress.
- **Display preferences** for PKR or USD formatting and compact numbers. This changes the display only and does not convert amounts.
- **Demo data** that you can load and remove at any time.
- **Local SQLite database** using SQLite WebAssembly, with the database file persisted in browser IndexedDB.
- **Local profile sign-in** with per-profile data separation and salted PBKDF2 password hashes.
- **Responsive layout** for desktop, tablet, and mobile, including a slide-out sidebar on small screens.
- **Goku mascot** on the landing page. It shows short budget tips and does not touch your data.

## Tech Stack

- **HTML5** for the page structure, with accessible landmarks, forms, and modals.
- **CSS3** with custom properties, glass surfaces, and media queries.
- **Vanilla JavaScript (ES6+)** with no framework and no build tools.
- **Chart.js 4.4.7** from a CDN for charts.
- **SQLite WebAssembly 1.13.0** from a CDN, persisted locally in IndexedDB.
- **Web Crypto API** for local password hashing.
- **Google Fonts**: Playfair Display for headings, DM Sans for UI text, and Space Mono for labels.

## Project Structure

```text
Budget-handler/
├── index.html                 # Landing page, app shell, views, modals, and mascot markup
├── assets/
│   └── landing-hero.webp      # Hero image used on the landing page
├── css/
│   ├── style.css              # Theme tokens, layout, components, and animations
│   ├── responsive.css         # Tablet and mobile rules, including the sidebar drawer
│   ├── landing.css            # Landing page styles and the sidebar home button
│   ├── mascot.css             # Goku mascot styles and motion
│   └── auth.css               # Local sign-in and profile creation screen
├── js/
│   ├── storage.js             # SQLite setup, migration, validation, formatting, demo data
│   ├── transactions.js        # Transaction add, edit, delete, filters, sorting, totals
│   ├── budget.js              # Monthly limit math and threshold warnings
│   ├── savings.js             # Savings goals and contributions
│   ├── analytics.js           # Chart.js setup, colours, and text fallbacks
│   ├── landing.js             # Landing page to app switching and live preview numbers
│   ├── mascot.js              # Goku mascot messages and rotation
│   └── app.js                 # Navigation, rendering, modals, and event wiring
├── README.md                  # Project overview and setup guide
├── DESIGN.md                  # Design notes and visual direction
├── PRD (1).md                 # Product requirements document
├── AGENTS (1).md              # Engineering and workflow notes
└── .gitignore                 # Local files that should not be committed
```

## Getting Started

The project is static, so there is nothing to install or build. Serve it over localhost or HTTPS so the browser can initialize SQLite and use Web Crypto for password hashing.

### Use a local server

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser. You can also use the VS Code **Live Server** extension.

## Local Login

The site opens on a local sign-in page. No email, phone number, or internet connection is needed.

- **Create an account:** choose the **Create an account** link. Use a username of 3 to 32 characters and a password of at least 8 characters, then confirm the password.
- **Sign in:** enter your username and password and select **Sign In**. The site then shows the home (landing) page. Select **Open dashboard** to go to your budget views.
- **Sign out:** the **Sign Out** button in the app sidebar returns you to the sign-in page. Your data stays in the browser.
- **Separate profiles:** each local profile has its own transactions, budget, and savings goals. The first account created receives any Budget Handler data that already exists in this browser. New accounts start with an empty dashboard.
- **Browser session:** your sign-in lasts for the current browser tab session. Close the tab and you must sign in again.
- **Limits:** this is a convenience lock only. Profiles and passwords stay in this browser, do not sync to other devices, and cannot be recovered if you forget the password.

## Deployment

The site is hosted on Vercel and linked to this GitHub repository. To deploy a new version from the command line:

```bash
vercel --prod
```

## Data and Privacy

- **Local accounts only:** usernames, salted password hashes, and profile data stay in this browser's SQLite database. Passwords are never stored as plain text.
- **Not server-grade authentication:** anyone with access to this browser's developer tools or site data can inspect or change the local database. Use this only as a convenience lock, not to protect sensitive information.
- **One browser, one device:** profiles and data do not sync between browsers or devices.
- **No cloud backup:** clearing site data or using private mode will remove or not keep your records.
- **Browser storage quota:** available space depends on the browser and device; clearing site data removes the database.
- **Existing data:** the first local account created receives existing Budget Handler records. Other accounts start with separate, empty dashboards.
- **Password recovery:** there is no server or password reset; a forgotten local password cannot be recovered.
- **Third-party assets:** the SQLite WebAssembly library and Chart.js are loaded from CDNs; financial data is not sent to them.
- **Demo data is optional:** use the Settings page to load it or remove it.

## Contributing

1. Fork the repository or create a new branch from `main`.
2. Keep changes small and focused on one feature or fix.
3. Test your change in a browser before you open a pull request.
4. Open a pull request into `main` and describe what changed.

## Budget Tips

- Record every expense on the same day so your monthly total stays accurate.
- Set a monthly limit you can keep, then raise it only when your income grows.
- Add a small amount to a savings goal each week. Small deposits add up.
- Check the Analytics page at the end of each month to see where your money went.
