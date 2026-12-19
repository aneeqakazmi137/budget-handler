# Budget Handler

**Budget Handler** is a responsive, single-user personal finance management dashboard built with semantic HTML5, CSS3, and Vanilla JavaScript (ES6+). It helps users record income and expenses, organize transactions by category, set and monitor a monthly spending limit, explore spending analytics, and track personal savings goals — all persisted locally in the browser.

## Technologies Used

- **HTML5**: Semantic single-page application structure (`index.html`) with accessible landmarks, forms, modals, and inline SVG icons.
- **CSS3**: Custom properties (`css/style.css`, `css/responsive.css`) implementing a Dark Glass Finance theme with responsive breakpoints for desktop, tablet, and mobile.
- **Vanilla JavaScript (ES6+)**: Modular client-side scripts (`js/storage.js`, `js/transactions.js`, `js/budget.js`, `js/savings.js`, `js/analytics.js`, `js/app.js`) without any frontend framework or build step.
- **Chart.js (v4.4.7 UMD)**: Client-side chart rendering via CDN with graceful textual fallbacks if offline or unavailable.
- **Google Fonts**: `Oswald` (display headings), `DM Sans` (UI/body), and `Space Mono` (metadata).
- **Browser LocalStorage**: Client-side persistence across sessions on the same browser and device.

## Project Structure

```text
Budget-handler/
├── index.html              # Single-page application shell, views, and modals
├── README.md               # Project overview and usage instructions
├── DESIGN.md               # Visual design system and token specification
├── PRD (1).md              # Product Requirements Document
├── AGENTS (1).md           # Engineering and workflow guidelines
├── css/
│   ├── style.css           # Core theme tokens, glass surfaces, layout, and components
│   └── responsive.css      # Tablet and mobile responsive rules and drawer navigation
└── js/
    ├── storage.js          # LocalStorage persistence, validation, formatting, demo data
    ├── transactions.js     # Transaction CRUD, filtering, sorting, and balance totals
    ├── budget.js           # Monthly budget calculations and threshold warnings
    ├── savings.js          # Savings goals creation, editing, contributions, and deletion
    ├── analytics.js        # Chart.js rendering and textual fallback summaries
    └── app.js              # SPA navigation, UI rendering, modals, and event wiring
```

## How to Run Locally

Because Budget Handler is a static client-side web application with no build step or backend server, you can run it in either of two ways:

1. **Direct file open**:
   - Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, or Safari).
2. **Local static server (recommended)**:
   - Using Python 3:
     ```bash
     python -m http.server 8000
     ```
     Then visit `http://localhost:8000` in your browser.
   - Or using VS Code **Live Server** extension: right-click `index.html` and select **Open with Live Server**.

## Features

- **Dashboard Overview**: Displays all-time net balance, current month income, current month expenses, remaining monthly budget, income-vs-expense and category charts, recent transactions, and savings goal progress.
- **Transaction Management**: Add, edit, and delete income and expense transactions with amount, category, local calendar date, and optional note. Search, filter by type or category, and sort by date or amount.
- **Monthly Budget Tracking**: Set a monthly spending limit and monitor real-time utilization with visual progress indicators and warning banners at 80% (approaching limit) and 100% (exceeded).
- **Analytics**: View period-filtered KPIs (top expense category, average expense, savings rate) alongside category breakdown, income-vs-expense, and monthly spending trend charts (with text summaries when Chart.js is unavailable).
- **Savings Goals**: Create, edit, and delete personal savings targets, record contributions, and track completion progress.
- **Settings & Demo Data**: Switch display currency formatting (`PKR` / `USD`, formatting only without exchange conversion), toggle compact number formatting, load or remove clearly labelled demo data, and clear all local data with confirmation.

## LocalStorage Limitations

- **Browser and device specific**: Data saved in LocalStorage stays only in the specific browser and device where it was created. It does not synchronize across devices or browsers.
- **No cloud backup**: There is no backend database or user account system. Clearing browser site data, cache/storage, or using private/incognito mode will remove or fail to persist records after the session ends.
- **Storage quota**: Browsers impose a per-origin LocalStorage limit (typically around 5 MB), which is ample for personal text records but not intended for large attachments.
- **Local-only privacy**: No financial data is transmitted to any external server.
