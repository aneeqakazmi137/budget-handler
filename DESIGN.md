# DESIGN.md — Budget Handler Design System

**Project:** Budget Handler  
**Design direction:** Dark Glass Finance  
**Version:** 1.0  
**Status:** Approved visual baseline

This document defines the visual and interaction system for Budget Handler. The uploaded finance dashboard screenshot is the primary reference for palette, atmosphere, and glass surfaces. The supplied `DESIGN-theverge.md` is a secondary reference for compatible typography, spacing, hierarchy, responsive behavior, and component discipline.

The project-specific rules in this document take precedence over conflicting rules in the source Verge-inspired document.

---

## 1. Design Vision

Create a premium-feeling, calm, modern personal finance dashboard with a dark plum foundation, translucent glass panels, restrained berry and rose accents, and clear financial information hierarchy.

The visual experience should feel:
- Sophisticated, not flashy.
- Soft and layered, not cluttered.
- Data-focused, not spreadsheet-like.
- Modern and atmospheric, while remaining readable.
- Consistent across dashboard, transactions, budget, analytics, savings, and settings.

**Primary reference:** the user's uploaded dark finance dashboard screenshot.  
**Secondary reference:** the user's `DESIGN-theverge.md`, used for compatible typographic hierarchy, spacing, rounded components, thin borders, and responsive principles.

Do not reproduce the reference screenshot pixel-for-pixel. Use it as visual direction and create an original Budget Handler interface.

## 2. Palette

The following values are project tokens sampled/estimated from the supplied screenshot's visual appearance. They are not claimed to be the original design's exact source values. Centralize them as CSS custom properties and adjust only through deliberate design review.

### 2.1 Core colors

| Token | HEX | Role |
|---|---|---|
| `--color-canvas` | `#17111B` | Main page background |
| `--color-surface` | `#211A27` | Solid fallback surface |
| `--color-surface-raised` | `#2A2330` | Raised panels and controls |
| `--color-plum` | `#351C32` | Deep plum accent |
| `--color-berry` | `#5A2137` | Berry accent |
| `--color-burgundy` | `#77394C` | Muted burgundy accent |
| `--color-rose` | `#BF2355` | Primary action/highlight accent |
| `--color-silver` | `#BEBAC2` | Secondary text and neutral detail |
| `--color-white` | `#FFFFFF` | Main text |
| `--color-muted` | `#A49DA9` | Muted text |
| `--color-blue-accent` | `#172C53` | Occasional chart/data accent |

### 2.2 Semantic colors

Use semantic colors sparingly and consistently. They must remain distinguishable in the dark palette.

| Token | Suggested value | Role |
|---|---|---|
| `--color-income` | `#78C9A5` | Income/success |
| `--color-expense` | `#E58A9F` | Expense |
| `--color-warning` | `#E6B96A` | Approaching budget limit |
| `--color-danger` | `#E36B78` | Budget exceeded/destructive state |
| `--color-info` | `#8DAED6` | Informational state |

Semantic colors are functional indicators, not extra decorative brand colors. Always pair them with labels, icons, or text.

### 2.3 CSS token starter

```css
:root {
  color-scheme: dark;

  --color-canvas: #17111B;
  --color-surface: #211A27;
  --color-surface-raised: #2A2330;
  --color-plum: #351C32;
  --color-berry: #5A2137;
  --color-burgundy: #77394C;
  --color-rose: #BF2355;
  --color-silver: #BEBAC2;
  --color-white: #FFFFFF;
  --color-muted: #A49DA9;
  --color-blue-accent: #172C53;

  --color-income: #78C9A5;
  --color-expense: #E58A9F;
  --color-warning: #E6B96A;
  --color-danger: #E36B78;
  --color-info: #8DAED6;

  --glass-bg: rgba(42, 35, 48, 0.58);
  --glass-bg-strong: rgba(33, 26, 39, 0.78);
  --glass-border: rgba(255, 255, 255, 0.12);
  --glass-highlight: rgba(255, 255, 255, 0.08);

  --text-primary: #FFFFFF;
  --text-secondary: #BEBAC2;
  --text-muted: #A49DA9;

  --radius-control: 12px;
  --radius-card: 20px;
  --radius-feature: 24px;
  --radius-pill: 40px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
}
```

## 3. Background and Atmosphere

The page canvas should remain dark plum, not pure black.

Use subtle, low-contrast atmospheric color shapes behind the interface. They may use layered radial gradients in plum, berry, burgundy, or muted rose. These effects should remain behind content and must not reduce text contrast.

Example direction:

```css
body {
  background:
    radial-gradient(ellipse at 12% 8%, rgba(90, 33, 55, 0.34), transparent 38%),
    radial-gradient(ellipse at 88% 18%, rgba(119, 57, 76, 0.22), transparent 34%),
    var(--color-canvas);
  color: var(--text-primary);
}
```

Gradients are allowed for the background atmosphere because the selected screenshot uses rich environmental lighting. Keep them subtle. Do not use loud multicolor gradients on every card or button.

## 4. Glassmorphism Rules

Glassmorphism is a defining part of this project, but it must be applied selectively.

### 4.1 Glass panel appearance
- Translucent plum/charcoal surface.
- Background blur behind the panel.
- Thin, low-opacity white or rose-tinted border.
- Soft inner highlight where useful.
- Rounded corners.
- Enough opacity to preserve readable text.

Example:

```css
.glass-panel {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-card);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
}
```

### 4.2 Strong glass
Use a stronger, more opaque glass surface for forms, dropdowns, and dense data areas:

```css
.glass-panel-strong {
  background: var(--glass-bg-strong);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: var(--radius-card);
  -webkit-backdrop-filter: blur(22px);
  backdrop-filter: blur(22px);
}
```

### 4.3 Glass do's and don'ts

**Do**
- Use glass for dashboard panels, navigation surfaces, dialogs, and selected cards.
- Keep text contrast high.
- Use restrained blur and border highlights.
- Provide a solid fallback background for browsers without backdrop-filter support.
- Test the interface with actual text and charts over the background.

**Don't**
- Put every small control inside a separate glass card.
- Make panels so transparent that charts or text become hard to read.
- Use excessive neon glow or heavy drop shadows.
- Blur text, icons, or chart labels.
- Make motion or blur essential to understanding the interface.

## 5. Typography

Use a bold, condensed or impactful display face for large headings and a highly readable sans-serif for interface content. Prefer available, free font alternatives.

Suggested font pairing:
- Display: `Anton`, `Oswald`, or `Archivo Black` (choose one).
- UI/body: `DM Sans`, `Inter`, or system sans-serif (choose one).
- Numeric/data emphasis: use the UI font with tabular numerals where supported.
- Optional mono labels: `Space Mono` for small uppercase metadata only.

Suggested CSS:

```css
:root {
  --font-display: "Oswald", "Arial Narrow", Impact, sans-serif;
  --font-ui: "DM Sans", Inter, system-ui, sans-serif;
  --font-mono: "Space Mono", "Courier New", monospace;
}

body {
  font-family: var(--font-ui);
  line-height: 1.6;
}

h1, h2, .display-heading {
  font-family: var(--font-display);
  line-height: 0.98;
  letter-spacing: 0.01em;
}
```

### 5.1 Type hierarchy

| Role | Desktop guidance | Weight |
|---|---:|---:|
| Main page heading | 42–56px | 700–900 |
| Feature/hero heading | 56–76px | 800–900 |
| Section heading | 24–32px | 700 |
| Card heading | 17–21px | 600–700 |
| Body | 14–16px | 400–500 |
| Secondary text | 12–14px | 400 |
| Metadata/kicker | 10–12px | 500–600 |

On small screens, scale display headings down without clipping. Do not use tiny text for important balances, form labels, or chart legends.

Use uppercase, tracked labels selectively for category kickers, timestamps, and small metadata. Do not make all interface text uppercase.

## 6. Layout and Spacing

Use an 8px-based spacing rhythm, with 4px increments for compact details.

Recommended:
- Outer desktop page padding: 32–48px.
- Main content maximum width: approximately 1280px.
- Sidebar width: approximately 220–260px on desktop.
- Dashboard grid gaps: 16–24px.
- Standard panel padding: 20–28px.
- Feature panel padding: 28–36px.
- Section spacing: 32–48px.
- Mobile page padding: 16–20px.

Use CSS Grid for dashboard card layouts and Flexbox for alignment, navigation, and compact component rows.

Avoid unnecessary nested containers. Keep the most important information visible without making the dashboard feel cramped.

## 7. Radius, Borders, and Depth

Use a consistent rounded system inspired by the supplied reference and compatible Verge principles.

| Element | Radius |
|---|---:|
| Inputs and compact controls | 10–12px |
| Small chips | 12–16px |
| Standard cards | 20px |
| Feature panels/modals | 24px |
| Pill buttons | 24–40px |
| Avatars/icon circles | 50% |

Prefer thin borders and subtle highlights over heavy shadows. A restrained shadow may be used where needed to separate a dialog from the page, but avoid a generic stack of large shadows.

## 8. Navigation

### Desktop
- Persistent left sidebar or clearly defined vertical navigation.
- Brand name/mark near the top.
- Clearly labelled Dashboard, Transactions, Budget, Analytics, Savings Goals, and Settings links.
- Active item indicated by a rose-tinted surface, thin accent border, or subtle inset marker.
- User/profile and data status near the lower navigation area if appropriate.

### Mobile
- Collapse the sidebar into a compact menu or drawer.
- Provide an obvious menu control with an accessible name.
- Ensure all navigation items remain keyboard and touch accessible.
- Do not allow the navigation overlay to trap users without a way to close it.

## 9. Dashboard Composition

The dashboard should prioritize the user's financial position and the next useful action.

Suggested hierarchy:

1. Header: page title, date/period context, and primary Add Transaction action.
2. Summary row: Balance, Income, Expenses, Remaining Budget.
3. Main analytics region: spending trend or income-vs-expense chart.
4. Supporting panels: category breakdown and budget progress.
5. Recent transactions list.
6. Savings goal preview.

Do not force every panel into the first viewport. Use a clear visual rhythm and allow the page to scroll naturally.

### Financial summary cards
- Balance is the strongest figure.
- Income and expenses have distinct labels and semantic indicators.
- Remaining budget is clearly tied to the active month.
- Use consistent currency formatting and tabular numerals.
- Never use sample values as if they were real user data.

## 10. Component Rules

### Buttons
**Primary action**
- Rose or restrained berry fill.
- High-contrast text.
- Rounded pill or 12–16px radius.
- Clear hover, active, disabled, and focus states.

**Secondary action**
- Transparent or translucent glass surface.
- Thin border.
- White/silver text.

**Destructive action**
- Use semantic danger color and explicit wording.
- Require confirmation for destructive record deletion or clearing all data.

Buttons should have a minimum touch target of approximately 44px where practical.

### Inputs and forms
- Dark translucent or solid surface.
- Clear visible label above or beside the input.
- Thin border at rest.
- Rose or silver focus border/ring.
- Clear validation text near the field.
- Do not rely on placeholder text as the only label.

### Transaction rows
- Clear category/icon, description, date, and amount.
- Income and expense must be distinguishable by sign, label, and semantic color.
- Provide accessible Edit and Delete controls.
- Keep rows readable on mobile; use stacked layouts if needed.

### Charts
- Use a restrained palette: berry, rose, silver, muted blue, and semantic colors.
- Avoid excessive gridlines and decorative labels.
- Include legends and accessible textual summaries.
- Ensure chart containers resize with their parent.
- Never make the chart the only way to access a key financial figure.

### Empty states
- Friendly concise explanation.
- One useful next action.
- No fake financial totals.
- Use simple iconography or restrained illustration if available.

### Modals and dialogs
- Use a stronger glass surface with sufficient opacity.
- Clear heading and close action.
- Keep forms short.
- Support keyboard focus and Escape where appropriate.
- Confirm destructive actions.

## 11. Interaction and Motion

Use subtle transitions, generally around 150–220ms.

Appropriate:
- Button background/border transitions.
- Navigation active-state transitions.
- Small opacity transitions for dialogs.
- Progress bar fill transitions.
- Subtle panel border changes on hover/focus.

Avoid:
- Large card lifts or scale animations.
- Constant pulsing.
- Long intro animations.
- Parallax that interferes with dashboard use.
- Motion that delays basic actions.

Respect `prefers-reduced-motion: reduce`.

## 12. Responsive Behavior

Use content-driven breakpoints. Suggested starting points:

| Range | Layout behavior |
|---|---|
| Below 400px | Single column; compact headings; drawer navigation |
| 400–767px | Single-column dashboard; stacked summary cards |
| 768–1023px | Two-column dashboard where content permits |
| 1024–1279px | Sidebar plus flexible dashboard grid |
| 1280px and above | Full dashboard layout with capped content width |

Rules:
- No horizontal page scrolling.
- Summary cards reflow instead of becoming unreadably narrow.
- Charts retain readable labels.
- Tables may become stacked transaction cards on narrow screens.
- Forms use full available width on mobile.
- Touch controls remain comfortably sized.
- Dialogs fit within the viewport and can scroll internally if necessary.

## 13. Accessibility

- Maintain readable contrast over translucent surfaces.
- Use semantic HTML and a logical heading order.
- Provide visible keyboard focus.
- Associate form labels with inputs.
- Give icon-only buttons accessible names.
- Use text/icons in addition to semantic colors.
- Provide chart summaries for users who cannot interpret the visual chart.
- Respect reduced-motion preferences.
- Do not use blur or color as the sole means of communicating status.

## 14. Design Consistency and Anti-Patterns

**Do**
- Use CSS custom properties for design tokens.
- Reuse buttons, cards, form controls, and status styles.
- Maintain consistent spacing and corner radii.
- Keep the palette controlled.
- Use the same navigation and page shell across sections.
- Check real content density, not just empty mockups.

**Do not**
- Introduce unrelated bright blue fintech branding.
- Use the original Verge mint/ultraviolet palette as the primary Budget Handler palette.
- Copy The Verge wordmark, proprietary fonts, or editorial identity.
- Apply glass blur to every element.
- Use illegible low-contrast grey text.
- Fill the dashboard with fake data without clearly labelling it as demo data.
- Use decorative gradients that compete with financial information.
- use giant headings inside compact utility cards.
- Make mobile layouts an afterthought.

## 15. Design Acceptance Checklist

A screen is visually ready when:
- It uses the approved dark plum palette.
- Glass surfaces have readable contrast and restrained blur.
- Typography hierarchy is consistent.
- Spacing and radii follow the tokens.
- Primary actions are visually clear.
- Income, expense, warning, and error states are understandable without color alone.
- The layout works at desktop, tablet, and mobile widths.
- Keyboard focus is visible.
- No decorative effect interferes with reading or using financial data.

---

**Design principle:** Dark, layered, and elegant — but always clear. The interface should make managing money feel organized and approachable, never visually overwhelming.
