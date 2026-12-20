# Budget Handler — Product Requirements Document (PRD)

**Project:** Budget Handler  
**Course:** Web Technologies  
**Document type:** Product Requirements Document  
**Version:** 1.0  
**Status:** Approved project baseline  
**Implementation:** HTML5, CSS3, Vanilla JavaScript  
**Application model:** Browser-local finance dashboard with separate local profiles

---

## 1. Product Overview

Budget Handler is a responsive personal finance management website that helps a user record income and expenses, organize transactions, set a monthly spending limit, understand spending patterns, and track savings goals. Multiple local profiles may use the same browser while keeping their dashboards separate.

The product is a practical finance-tracking tool. It is **not** a banking application, payment service, investment platform, or source of professional financial advice.

The website will be implemented using semantic HTML, CSS, and plain JavaScript. User data and local profile credentials will be persisted in a SQLite database compiled to WebAssembly, with the database file stored in browser IndexedDB. No server-side backend is used.

## 2. Problem Statement

People often rely on memory, scattered notes, or spreadsheets to track everyday spending. This makes it difficult to understand where money goes, how much of a monthly budget remains, and whether savings goals are progressing.

Budget Handler addresses this problem by providing a simple, organized interface for recording transactions and viewing useful summaries in one place.

## 3. Product Goals

1. Provide a clear overview of the user's current financial activity.
2. Make it easy to add, view, edit, and delete income and expense records.
3. Organize expenses into understandable categories.
4. Let the user set and monitor a monthly spending budget.
5. Present spending patterns through readable summaries and charts.
6. Let the user create and track personal savings goals.
7. Preserve each profile's data between browser sessions on the same browser and device.
8. Demonstrate practical use of HTML, CSS, and JavaScript concepts taught in the course.

## 4. Target User

The first release is designed for people sharing one browser/device who want separate local finance profiles.

Typical use cases include:
- A student tracking pocket money and daily spending.
- A working individual recording salary, bills, and expenses.
- A beginner who wants a simple budget overview.
- A saver monitoring progress towards a personal goal.

The application does not support shared household budgets or team access in version 1.0.

## 5. Product Scope

### 5.1 In scope — version 1.0

- Dashboard overview.
- Add income.
- Add expenses.
- Transaction list and transaction history.
- Edit and delete transactions.
- Expense categories.
- Monthly budget creation and editing.
- Budget progress and budget warnings.
- Spending summaries and charts.
- Savings goals and progress updates.
- Basic settings, including display preferences and currency selection where implemented.
- Local SQLite persistence using SQLite WebAssembly and IndexedDB.
- Local profile registration and sign-in with per-profile data separation.
- Form validation and helpful empty/error/success states.
- Responsive desktop, tablet, and mobile layouts.
- Sample/demo data option or a clear empty state for first-time use.

### 5.2 Out of scope — version 1.0

- Bank account connections or automatic bank imports.
- Online payments, transfers, or payment processing.
- Investment, loan, or cryptocurrency management.
- Business accounting or tax filing.
- Server-backed accounts or authentication.
- Cloud synchronization or sharing profiles across devices.
- AI financial advice.
- Real-time collaboration.
- Paid APIs or services.
- Sensitive banking credentials or card information.

These exclusions keep the project achievable, safe, and aligned with the course requirements.

## 6. Core User Experience

### 6.1 Main navigation

The application will use a consistent dashboard shell with navigation to:

1. **Dashboard** — overview of the user's finances.
2. **Transactions** — full transaction history and management.
3. **Budget** — monthly spending limit and progress.
4. **Analytics** — category and period-based spending summaries.
5. **Savings Goals** — targets and saved amounts.
6. **Settings** — basic preferences and data controls.

Navigation may be implemented as separate HTML pages sharing a common visual system, or as sections within a single page if the implementation remains understandable. The chosen implementation must use plain HTML, CSS, and JavaScript.

### 6.2 First-time experience

When there is no saved data:
- Show a welcoming empty dashboard rather than misleading financial totals.
- Explain how to add the first income or expense.
- Provide a clear primary action to add a transaction.
- Show empty states for charts, transactions, and savings goals.
- Do not silently populate the user's real records with fabricated transactions.

Optional sample data may be offered through an explicit **Load demo data** action. Demo data must be clearly identified and removable.

## 7. Functional Requirements

### FR-01 — Dashboard overview

The dashboard shall display a summary calculated from saved records:
- Current balance.
- Income total for the selected/current month.
- Expense total for the selected/current month.
- Remaining monthly budget.
- Budget utilization.
- Savings goal progress, when goals exist.
- Recent transactions.

Calculations must be derived from transaction and budget data. Summary values must not be hardcoded.

**Balance definition:** total recorded income minus total recorded expenses across the stored transaction history, unless the interface explicitly labels a different selected period.

**Monthly totals:** income and expenses whose transaction dates fall within the selected calendar month.

### FR-02 — Add income

The user shall be able to add an income transaction with:
- Amount.
- Date.
- Category or income source.
- Optional short note/description.

The amount must be a valid positive number. Required fields must be validated before saving.

### FR-03 — Add expense

The user shall be able to add an expense transaction with:
- Amount.
- Date.
- Expense category.
- Optional short note/description.

The amount must be a valid positive number. Required fields must be validated before saving.

Suggested initial expense categories:
- Food
- Transport
- Bills
- Shopping
- Education
- Health
- Entertainment
- Other

Suggested income categories:
- Salary
- Allowance
- Freelance
- Gift
- Other

Categories should be easy to maintain in JavaScript. Custom categories are optional and should only be added if they do not complicate the core project.

### FR-04 — Transaction history

The user shall be able to:
- View saved income and expense records.
- See transaction type, amount, category, date, and note where available.
- Identify income and expenses visually without relying on color alone.
- Sort or filter records by date, type, and category.
- See a useful empty state when no records match the filter.

### FR-05 — Edit and delete transactions

The user shall be able to edit an existing transaction and save the changes.

The user shall be able to delete a transaction after a confirmation step. Dashboard totals, charts, and budget progress must update after an edit or deletion.

### FR-06 — Monthly budget

The user shall be able to set or update a monthly spending limit.

The dashboard shall calculate:
- Total expenses for the relevant month.
- Remaining budget = budget limit minus monthly expenses.
- Budget usage percentage = monthly expenses divided by budget limit, multiplied by 100.

If the budget is zero or missing, the application must avoid division-by-zero errors and show an appropriate setup state.

### FR-07 — Budget warnings

The application shall show a clear warning when monthly spending approaches or exceeds the budget.

Recommended default thresholds:
- Below 80%: normal progress.
- At or above 80% and below 100%: approaching limit.
- At or above 100%: budget exceeded.

Thresholds should be centralized in JavaScript so they can be changed consistently. Warnings are informational and must not block transaction entry.

### FR-08 — Analytics and charts

The analytics area shall display understandable summaries such as:
- Expenses by category.
- Income versus expenses for a selected period.
- A recent monthly spending trend where sufficient records exist.

Use Chart.js for chart rendering if the library is available. Chart data must be generated from saved transactions. Charts must have titles/labels and must remain understandable on smaller screens.

If Chart.js cannot load, the application should still show text summaries or a graceful fallback instead of breaking the page.

### FR-09 — Savings goals

The user shall be able to:
- Create a savings goal with a name and target amount.
- Record the amount saved so far or add contributions.
- View progress towards the target.
- Edit or delete a goal.

Progress percentage = saved amount divided by target amount, multiplied by 100. The UI must handle a zero or invalid target safely and should not display progress above 100% as though the target were incomplete.

A goal is a personal tracking record; the application does not move or hold money.

### FR-10 — Settings and data controls

Provide simple settings appropriate to a local-only application:
- Currency display preference, if currency selection is implemented.
- Optional theme/display preference only if consistent with the approved design.
- Clear all local application data, protected by a confirmation step.
- Optional load/reset demo data controls, clearly labelled.

Do not request or store bank logins, card numbers, or other sensitive credentials. Local profile passwords must never be stored as plain text; store salted PBKDF2 hashes only.

### FR-11 — Local persistence

Use a local SQLite database, persisted in browser IndexedDB, to save per-profile:
- Transactions.
- Monthly budget settings.
- Savings goals.
- Basic user preferences.
- Profile usernames and salted password hashes.

The application shall:
- Load saved data on startup.
- Save changes after successful user actions.
- Handle missing, malformed, or inaccessible database data gracefully.
- Use a consistent, versioned storage structure where practical.
- Avoid overwriting valid saved data with empty defaults during a parsing error.

The database is browser- and device-specific. Data will not automatically synchronize across devices and may be removed if browser site data is cleared. Migrate existing Budget Handler records to the first local profile created.

Local profile sign-in is a convenience lock, not server-grade authentication or secure authorization. Anyone with access to browser developer tools or site data can inspect or modify the database. Do not use it to protect sensitive information.

## 8. Data Model

Use plain JavaScript objects and arrays. A suggested logical structure follows.

### Transaction

```js
{
  id: "unique-id",
  type: "income", // or "expense"
  amount: 1250.00,
  category: "Food",
  date: "2026-12-19",
  note: "Optional description",
  createdAt: "ISO timestamp",
  updatedAt: "ISO timestamp"
}
```

### Monthly budget

```js
{
  month: "2026-12",
  limit: 30000,
  currency: "PKR"
}
```

### Savings goal

```js
{
  id: "unique-id",
  name: "Laptop",
  targetAmount: 100000,
  savedAmount: 25000,
  createdAt: "ISO timestamp",
  updatedAt: "ISO timestamp"
}
```

### Preferences

```js
{
  currency: "PKR"
}
```

These are logical examples, not a requirement to use a backend or a particular database schema. Validate data before saving and when loading it.

## 9. Non-Functional Requirements

### Usability
- Keep common actions easy to find.
- Use clear labels and understandable financial terminology.
- Provide feedback after successful actions and when validation fails.
- Use confirmation before destructive actions.

### Responsive design
- Support desktop, tablet, and mobile widths.
- Avoid horizontal overflow.
- Reflow navigation and dashboard cards appropriately.
- Keep forms and controls usable on touch screens.

### Accessibility
- Use semantic HTML landmarks and headings.
- Associate form labels with their inputs.
- Ensure keyboard access and visible focus states.
- Maintain sufficient text/background contrast.
- Do not communicate income, expense, or warning states through color alone.
- Provide accessible names for icon-only controls.

### Performance and reliability
- Keep JavaScript modular and avoid unnecessary dependencies.
- Avoid blocking the interface during normal interactions.
- Handle empty arrays, missing values, invalid dates, and invalid amounts.
- Do not allow a failed chart or optional library to disable transaction management.

### Privacy
- Keep data in the user's browser.
- Clearly communicate that profiles are browser-local, not cloud accounts or backup.
- Never transmit financial records to an external service.
- Do not include real personal financial information in screenshots or demo data.

## 10. User Flows

### Add a transaction
1. User opens Dashboard or Transactions.
2. User selects Add Income or Add Expense.
3. User completes the form.
4. JavaScript validates the input.
5. The transaction is saved to SQLite.
6. The interface refreshes the transaction list and all dependent summaries.

### Edit a transaction
1. User selects Edit on a transaction.
2. Existing values populate the form.
3. User changes one or more values.
4. JavaScript validates and saves the update.
5. Dependent dashboard and analytics values recalculate.

### Set a monthly budget
1. User opens Budget.
2. User enters a valid monthly limit.
3. The budget is saved locally.
4. The application calculates monthly spending and remaining budget.
5. A progress state or warning is displayed.

### Create a savings goal
1. User opens Savings Goals.
2. User enters a goal name and target amount.
3. The goal is saved.
4. User records contributions.
5. Progress is recalculated and displayed.

## 11. Validation and Business Rules

- Amounts must be finite positive numbers.
- Budget limit and savings target must be positive numbers.
- A transaction must have a supported type and valid date.
- Required text fields must not be blank.
- User-entered notes should be rendered safely as text, not injected as HTML.
- Deleting a transaction requires confirmation.
- Editing/deleting records must update all calculated totals.
- Dates must be handled consistently using local calendar dates; avoid accidental day shifts caused by UTC conversion.
- Currency formatting must match the selected currency and must not imply exchange-rate conversion.
- If currency selection exists, changing the display currency changes formatting only. It does not convert stored amounts.

## 12. Acceptance Criteria

The first release is considered complete when:

1. The site loads without JavaScript errors in a modern browser.
2. The dashboard shows correct values based on stored records.
3. A user can add income and expense records.
4. Records remain after refreshing the browser.
5. A user can edit and delete records.
6. Search/filter/sort controls work as documented.
7. Monthly budget progress and warnings are calculated correctly.
8. Analytics are based on actual stored transactions.
9. A user can create, update, and delete savings goals.
10. Empty, invalid, and error states are handled clearly.
11. The layout works at desktop, tablet, and mobile widths.
12. The interface follows DESIGN.md.
13. The application uses HTML, CSS, and Vanilla JavaScript without an unapproved framework.
14. The README explains how to run the project, local profile behavior, and browser-local SQLite limitations.

## 13. Development Constraints

- Required: HTML5, CSS3, Vanilla JavaScript.
- Allowed: SQLite WebAssembly persisted in IndexedDB and a small client-side chart library such as Chart.js.
- No React, Next.js, Vue, Angular, Svelte, or other frontend framework.
- No TypeScript or build system unless the instructor explicitly changes the requirements.
- No paid APIs, subscriptions, or hosted backend.
- No Firebase requirement for this web version.
- SQLite WebAssembly is an approved runtime dependency for browser-local persistence. Local profile sign-in uses browser Web Crypto; explain any other new dependencies and obtain project-owner approval.

## 14. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Browser site data is cleared or local password is forgotten | Explain local-only storage and lack of password recovery; offer export/import only if time permits |
| Invalid or malformed saved data | Validate on load and preserve recoverable data |
| Incorrect totals | Centralize calculation functions and test edge cases |
| Chart library unavailable | Provide textual summaries and graceful fallback |
| Scope becomes too large | Complete core transaction and budget workflows before optional polish |
| AI agent changes the stack | Enforce AGENTS.md and review dependencies |
| Visual effects reduce readability | Keep glass opacity and blur restrained; test contrast |

## 15. Future Possibilities — Not Version 1.0 Commitments

Potential future extensions include CSV export/import, printable reports, recurring transaction templates, more detailed date filters, and cloud synchronization. These must not delay the approved first release.

---

**Product principle:** Make everyday money tracking clear, calm, and approachable. The interface should look polished, but correctness, usability, and explainable course-level code come first.
