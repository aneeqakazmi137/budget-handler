# AGENTS.md — Budget Handler

These instructions apply to AI coding agents working in this repository, including OpenCode, Antigravity, and other assistants.

## 1. Read Before You Work

Before creating, editing, or deleting project files:

1. Read `PRD.md` to understand product requirements and scope.
2. Read `DESIGN.md` to understand the visual system and UI behavior.
3. Inspect the existing project structure and relevant source files.
4. Identify the smallest safe implementation step.
5. Explain the intended changes briefly before making broad or destructive changes.

If instructions conflict:
- Product behavior and scope: follow `PRD.md`.
- Visual design: follow `DESIGN.md`.
- Technical workflow and coding constraints: follow this `AGENTS.md`.
- Explicit, newer instructions from the project owner take precedence over older project documentation. Update the relevant document when a decision changes.

Do not assume that a feature is approved simply because it is common in finance applications.

## 2. Project Identity

**Name:** Budget Handler  
**Purpose:** Personal finance tracking website with browser-local profiles
**Course:** Web Technologies  
**Primary stack:** HTML5, CSS3, Vanilla JavaScript  
**Persistence:** SQLite WebAssembly persisted in browser IndexedDB
**Design direction:** Dark Glass Finance

This is a course project intended to demonstrate the fundamentals of web development. The code must remain understandable and explainable to a student.

## 3. Strict Technology Rules

### Required
- Semantic HTML5.
- Modern CSS3.
- Plain browser JavaScript (ES6+).
- SQLite WebAssembly with IndexedDB for local persistence.
- Browser Web Crypto for local profile password hashing.
- Chart.js may be used for charts if needed.
- Lucide icons may be used through an approved browser-friendly method, or use simple inline SVG/icons where appropriate.

### Do not introduce without explicit approval
- React, Next.js, Vue, Angular, Svelte, or another frontend framework.
- TypeScript.
- Node-based application frameworks or a server runtime.
- Tailwind, Bootstrap, Material UI, or another CSS framework.
- Firebase, Supabase, or a cloud database.
- Server-backed authentication, cloud profiles, or multi-device sync.
- Paid APIs, premium assets, or paid dependencies.
- A bundler/build system that is not needed for this static project.

Use browser-native APIs and simple files. Do not add a dependency just because it is familiar.

## 4. Core Engineering Principles

- Prefer readable, straightforward code over clever abstractions.
- Use descriptive names for variables and functions.
- Keep functions focused and reasonably small.
- Avoid duplicated calculation logic.
- Separate data handling, calculations, rendering, and event handling where practical.
- Use `const` by default and `let` when reassignment is required.
- Avoid global variables where practical; use clear module boundaries or a small application namespace.
- Do not use `eval`.
- Do not inject user-provided strings through `innerHTML`. Prefer `textContent`, DOM creation, and safe attribute assignment.
- Do not silently swallow errors.
- Add comments to explain non-obvious logic, not every line.
- Do not minify or compress source files during development.

## 5. Suggested Project Structure

Keep the project simple. The following structure is a recommended starting point, not permission to create every file before it is needed.

```text
BUDGET-HANDLER/
├── index.html
├── pages/
│   ├── transactions.html
│   ├── budget.html
│   ├── analytics.html
│   ├── savings.html
│   └── settings.html
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── transactions.js
│   ├── budget.js
│   ├── analytics.js
│   └── savings.js
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
├── PRD.md
├── AGENTS.md
├── DESIGN.md
└── README.md
```

Do not create empty placeholder files or unnecessary folders. If a smaller structure is clearer for the current implementation, use it and update the README.

## 6. Browser-Local Data and Profile Rules

- Keep storage access centralized in `storage.js` or an equivalent small module.
- Use consistent, documented SQLite tables and a storage schema version.
- Parse legacy LocalStorage values defensively during the one-time migration.
- Validate loaded records before using them.
- Do not overwrite malformed or potentially recoverable user data with empty defaults without warning.
- Save only after a successful validated operation.
- Use stable unique IDs for transactions and savings goals.
- Update dependent dashboard summaries after create, edit, or delete operations.
- Never store plain-text passwords. Local profile passwords may be persisted only as salted PBKDF2 hashes, and the UI must explain the local login's security limitations.
- Do not store bank credentials, card numbers, or other sensitive authentication data.
- Clearly explain that browser-local profiles are specific to the current browser/device and are not cloud backup.

## 7. Financial Calculation Rules

Centralize calculation logic and test it with known examples.

- Income totals include only transactions whose type is `income`.
- Expense totals include only transactions whose type is `expense`.
- Balance = all recorded income minus all recorded expenses.
- Monthly totals include records in the selected calendar month.
- Remaining budget = monthly limit minus monthly expenses.
- Budget percentage = monthly expenses / monthly limit × 100, only when the limit is greater than zero.
- Savings progress = saved amount / target amount × 100, only when target is greater than zero.
- Never allow `NaN`, `Infinity`, or invalid dates to appear in the UI.
- Do not treat changing a currency display preference as currency conversion.
- Use a consistent local-date strategy to avoid off-by-one-day errors.

Do not hardcode dashboard totals or chart data.

## 8. Forms, Events, and Security

- Use real HTML forms with associated labels.
- Validate required values in JavaScript before saving.
- Validate positive finite numeric amounts.
- Use appropriate input types and helpful error messages.
- Prevent accidental double submission where relevant.
- Ask for confirmation before destructive deletion or clearing all data.
- Render user notes and category names as text, not executable HTML.
- Use event delegation where it genuinely simplifies dynamic lists; do not over-engineer.
- Ensure buttons have correct `type` attributes.
- Keep keyboard focus visible.

## 9. Design Implementation Rules

`DESIGN.md` is the source of truth for the visual system.

- Follow its design tokens rather than inventing new colors.
- Use the screenshot-inspired plum, aubergine, berry, rose, and silver palette.
- Use glassmorphism selectively for meaningful surfaces.
- Preserve readable contrast and clear hierarchy.
- Follow the typography, spacing, radii, and responsive rules in `DESIGN.md`.
- Avoid excessive blur, glow, animation, gradients, and decorative elements.
- Do not copy The Verge branding, wordmark, proprietary fonts, or editorial content. Use only compatible design principles.
- Do not replace the chosen palette with generic blue fintech styling.
- Avoid making every element a glass card; reserve stronger treatments for key panels.

## 10. Accessibility and Responsive Requirements

- Use semantic landmarks, headings, labels, and buttons.
- Provide accessible names for icon-only buttons.
- Ensure controls can be used with a keyboard.
- Show visible focus states.
- Do not communicate meaning through color alone.
- Respect `prefers-reduced-motion`.
- Test at narrow mobile, tablet, and desktop widths.
- Prevent horizontal page overflow.
- Make forms and controls touch-friendly.

## 11. Development Workflow

Work in small, reviewable phases:

1. Inspect and report the current project state.
2. State the implementation plan and files to be changed.
3. Implement one coherent feature or UI area.
4. Check links, script paths, console errors, and responsive behavior.
5. Test the relevant user flow.
6. Summarize what changed, how it was tested, and any known limitations.
7. Wait for the project owner before beginning a large unrelated phase.

Do not rewrite the entire project to fix a small issue. Preserve working code and unrelated files.

## 12. Testing Checklist

For each relevant feature, test:
- Normal valid input.
- Empty required fields.
- Invalid or negative amount.
- Decimal amount.
- Edit and delete.
- Empty data state.
- Browser refresh and persistence.
- Missing or malformed stored data.
- Mobile layout.
- Keyboard interaction and visible focus.

For calculations, test at least:
- No transactions.
- Income only.
- Expense only.
- Income and expenses together.
- Month boundary dates.
- No budget configured.
- Spending below, near, and above the budget.
- Savings target reached and exceeded.

If automated tests are not configured, use a documented manual test checklist. Do not claim tests passed unless they were actually run.

## 13. Dependency and Network Discipline

- Prefer no dependency when browser-native functionality is sufficient.
- If using Chart.js, pin or document the version and provide a graceful fallback.
- Avoid loading random scripts from unknown CDNs.
- Do not add paid services.
- Explain any new external library and why it is necessary.
- The core transaction, budget, and storage features must not depend on the chart library.

## 14. Git and File Safety

- Do not delete or overwrite user files without explicit approval.
- Do not reset, force-push, or rewrite Git history.
- Do not commit secrets, credentials, or real personal financial data.
- Keep changes focused and inspect `git status` before suggesting a commit.
- The project owner decides when changes are committed or pushed.

## 15. Completion Report Format

At the end of each implementation task, report:

1. **Implemented:** what now works.
2. **Files changed:** exact paths.
3. **Verification:** commands or manual checks actually performed.
4. **Limitations:** anything incomplete or untested.
5. **Next step:** one sensible next task.

Never claim completion based only on generated code. Verify the result in the browser when possible.

---

**Non-negotiable principle:** Build a reliable, understandable HTML/CSS/JavaScript student project. Product functionality and data correctness come before decorative polish.
