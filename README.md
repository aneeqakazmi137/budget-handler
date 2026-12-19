# Budget Handler

A clean, private personal finance website for tracking income, expenses, monthly budgets, spending analytics, and savings goals. Everything is stored in your browser, with no sign up and no server.

**Live site:** [budget-handler-three.vercel.app](https://budget-handler-three.vercel.app)

---

## Overview

Budget Handler is a single-page application built with plain HTML, CSS, and JavaScript. It needs no build step and no backend. Open the site, add a transaction, and the dashboard updates right away.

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
- **Local-only storage** so your data never leaves your device.
- **Responsive layout** for desktop, tablet, and mobile, including a slide-out sidebar on small screens.
- **Goku mascot** on the landing page. It shows short budget tips and does not touch your data.

## Tech Stack

- **HTML5** for the page structure, with accessible landmarks, forms, and modals.
- **CSS3** with custom properties, glass surfaces, and media queries.
- **Vanilla JavaScript (ES6+)** with no framework and no build tools.
- **Chart.js 4.4.7** from a CDN for charts.
- **Google Fonts**: Playfair Display for headings, DM Sans for UI text, and Space Mono for labels.
- **LocalStorage** for saving all user data in the browser.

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
│   └── mascot.css             # Goku mascot styles and motion
├── js/
│   ├── storage.js             # LocalStorage helpers, validation, formatting, demo data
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

The project is static, so there is nothing to install or build.

### Open the file directly

Open `index.html` in a modern browser such as Chrome, Edge, Firefox, or Safari.

### Use a local server (recommended)

```bash
python -m http.server 8000
```

 You can also use the VS Code **Live Server** extension.

## Deployment

The site is hosted on Vercel and linked to this GitHub repository. To deploy a new version from the command line:

```bash
vercel --prod
```

## Data and Privacy

- **No server or account:** all records stay in your browser's LocalStorage. No financial data is sent anywhere.
- **One browser, one device:** data does not sync between browsers or devices.
- **No cloud backup:** clearing site data or using private mode will remove or not keep your records.
- **Storage limit:** browsers usually allow about 5 MB per site, which is enough for personal text records.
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
