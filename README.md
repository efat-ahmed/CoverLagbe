# CoverLagbe? — BRAC University Assignment Cover Page Generator

**Live:** [coverlagbe.vercel.app](https://coverlagbe.vercel.app/)

CoverLagbe? is a modern, responsive web app for BRAC University students to create, customize, and export professional assignment cover pages in standard A4 format (794×1123 px). Type the course code and section, and the course title, faculty name, and department fill in automatically. Everything else stays fully editable.

---

## Features

### Smart Auto-Fill
- **Course title from course code**: type `CSE220` and the course title fills in (works for lab codes like `CSE110L` too).
- **Faculty from course code + section**: enter the first student's section and the faculty name is filled in. It tolerates formats like `4` vs `04`, `(Closed)`, and `S47- Online`. Where only initials are known, initials are shown; where they can be resolved, the full name is used.
- **Department from course code prefix**: `CSE` → Department of Computer Science and Engineering, `EEE` → Department of Electrical and Electronic Engineering, `BUS`/`FIN`/`MKT` → BRAC Business School, and so on. Unknown prefixes leave the field untouched.
- **Department presets**: the department field is a combobox. Pick a preset or type any custom name.
- **Manual override always wins**: if you edit a field yourself, auto-fill will not overwrite it for that course. Auto-filled fields show a small hint, and you can reset a field back to the auto value.
- **Works even when data is unavailable**: if the course data cannot be loaded, every field simply stays manual.

### Templates & Layout
- **6 Distinct Academic Templates**:
  - **Classic Academic**: Traditional, centered layout with elegant scholarly typography and clean rules.
  - **Modern Blue**: Contemporary split-header layout using official BRAC University blue accents.
  - **Minimal Professional**: Generous whitespace, refined hairline borders, and understated typography.
  - **Editorial Style**: Asymmetric typography, publication-grade serif headings, and an editorial layout.
  - **Geometric Blue**: Architectural accents, clean geometric framing, and structured evaluation cards.
  - **Premium Formal**: Deep blue executive band, formal evaluation boxes, and high-contrast group layout.
- **Adaptive Layout Engine**: Automatically scales spacing, typography, and student cards for 4–6 group members (capped at 6), long assignment titles (150+ chars), and custom metadata fields without clipping or overlapping.
- **Visibility toggles**: show or hide logo, department, assignment number, course code, semester, section, teacher designation, date, and custom fields.
- **Accent colors & fonts**: multiple BRAC-inspired accent palettes and font pairings.

### Export & Offline
- **High-Fidelity PDF & JPG Export**:
  - 300 DPI JPG and single-page A4 PDF via `html-to-image` and `jsPDF` (both loaded on demand).
  - Exports are rendered from an isolated offscreen, unscaled clone so they match the preview regardless of UI zoom.
  - Fonts are embedded as base64 with automatic retry and error reporting in the progress modal.
  - Memory-safe progressive fallback: retries at lower pixel ratios if the browser runs low on canvas memory.
- **Offline-Capable PWA**: built with `vite-plugin-pwa` (Workbox `generateSW`, `autoUpdate`). The app shell, fonts, logo, and icons are precached, so editing and exporting work offline.
- **Print Friendly**: `@media print` rules with `.no-print` on all toolbars and panels for clean native printing (`Ctrl+P` / `Cmd+P`).

### Other
- **Self-hosted academic fonts**: 7 `woff2` files served from `/public/fonts/` (Cinzel, JetBrains Mono, Merriweather, Playfair Display, Plus Jakarta Sans) for fast rendering and offline-safe exports.
- **Custom institutional logo**: ships with the BRAC University logo; upload your own via the **Custom Logo** modal (500 KB limit, `localStorage` quota handling).
- **Client-side draft persistence**: your draft is autosaved in the browser's `localStorage`. No login, no server, no database.
- **Privacy-friendly analytics**: GA4 events are sent only for non-personal usage metadata (e.g. template and export format). Names, IDs, and other form content are never sent.

---

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Bundler & Build**: Vite + `vite-plugin-pwa` (Workbox)
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Export Engine**: `html-to-image` + `jspdf` (lazy-loaded)
- **Hosting**: Vercel (with rewrites for the course data proxy)
- **Package Manager**: Bun (`bun.lock`) / npm

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js (v18+)

### Installation & Development

Using Bun:
```bash
bun install
bun run dev      # http://localhost:3000
```

Using npm:
```bash
npm install
npm run dev      # http://localhost:3000
```

In development, Vite proxies `/api/connect.json` to the course data source, so auto-fill works locally the same way as in production.

### Build & Lint

```bash
bun run lint     # tsc --noEmit
bun run build    # production build
# or: npm run lint / npm run build
```

### Deploying to Vercel

Import the repo into Vercel. No environment variables are required. `vercel.json` already contains the rewrites that proxy course data requests through your own domain:

```json
{
  "rewrites": [
    { "source": "/api/connect.json", "destination": "https://usis-cdn.eniamza.com/connect.json" },
    { "source": "/api/usisdump.json", "destination": "https://usis-cdn.eniamza.com/usisdump.json" }
  ]
}
```

---

## Project Structure

```text
coverlagbe/
├── public/
│   ├── fonts/                   # 7 self-hosted woff2 font files
│   ├── connect-slim.json        # Bundled fallback snapshot of course data
│   ├── og.png                   # 1200x630 social share image
│   ├── pwa-192x192.png          # PWA icons
│   ├── pwa-512x512.png
│   ├── pwa-maskable-512x512.png
│   ├── manifest.webmanifest     # Web App Manifest
│   ├── university-logo.svg      # Default BRAC University logo
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── templates/           # 6 A4 cover page templates (794x1123 px)
│   │   │   ├── ClassicAcademicTemplate.tsx
│   │   │   ├── ModernBlueTemplate.tsx
│   │   │   ├── MinimalProfessionalTemplate.tsx
│   │   │   ├── EditorialStyleTemplate.tsx
│   │   │   ├── GeometricBlueTemplate.tsx
│   │   │   ├── PremiumFormalTemplate.tsx
│   │   │   ├── CoverPageRenderer.tsx
│   │   │   └── UniversityLogo.tsx
│   │   ├── AdminLogoModal.tsx       # Custom logo upload modal
│   │   ├── EditorPanel.tsx          # Form + auto-fill logic (title, faculty, department)
│   │   ├── ExportProgressModal.tsx  # Export stages, warnings, errors
│   │   ├── Footer.tsx
│   │   ├── Header.tsx               # App bar, sample loader, logo modal trigger
│   │   ├── PreviewPanel.tsx         # Live scaled A4 preview
│   │   ├── ResetConfirmModal.tsx
│   │   ├── StepProgressBar.tsx      # Details -> Design -> Export
│   │   └── TemplateGalleryStep.tsx  # Template selector
│   ├── config/
│   │   └── constants.ts         # Palettes, templates, defaults, sample projects
│   ├── types/
│   │   └── coverPage.ts         # CoverPageData, StudentInfo, etc.
│   ├── utils/
│   │   ├── analytics.ts         # Non-PII GA4 event helpers
│   │   ├── courseData.ts        # Course title & faculty lookup (load, cache, fallback)
│   │   ├── departmentData.ts    # Course prefix -> department mapping + presets
│   │   ├── exportUtils.ts       # Offscreen clone + PDF/JPG export engine
│   │   ├── fontUtils.ts         # woff2 base64 caching & embed CSS
│   │   ├── logoConfig.ts        # Logo persistence in localStorage
│   │   └── storage.ts           # Draft persistence, migration, deduped writes
│   ├── App.tsx                  # App state & step router
│   ├── index.css                # Global styles, @font-face, Tailwind v4
│   └── main.tsx
├── index.html                   # Entry with OpenGraph & Twitter meta tags
├── vercel.json                  # Course data proxy rewrites
├── package.json
└── vite.config.ts               # Vite, Tailwind, PWA, dev proxy
```

---

## How It Works

### 1. Course Data & Auto-Fill (`courseData.ts`)
Course titles and faculty come from the public **Connect Unlocked** dataset (`connect.json`), the same community source used by the BRACU Connect tools. The app loads it in this order and never crashes if a step fails:

1. Fresh `localStorage` cache (12-hour TTL)
2. Live fetch from `/api/connect.json` (same-origin proxy, 8 second timeout)
3. Stale cache, if the live fetch fails
4. Bundled `/connect-slim.json` snapshot (marked as possibly outdated)
5. Nothing, so all fields stay manual

Course codes and sections are normalized (case, spaces, leading zeros, lab suffixes) before lookup. Lookups are debounced, guarded against out-of-order responses, and respect manual overrides.

### 2. Department Auto-Fill (`departmentData.ts`)
The course code prefix (e.g. `CSE` from `CSE220`) is mapped to a department name. The department shows once in the header under the university name and is controlled by the **Department Name** visibility toggle. The teacher block shows only the teacher's name and designation. No department is shown there.

> The prefix-to-department mapping is a best-effort list. If BRAC University renames or reorganizes departments, update `COURSE_PREFIX_TO_DEPARTMENT` in `departmentData.ts`.

### 3. Draft Persistence (`storage.ts`)
- The full form is autosaved to `localStorage` (`covercraft_assignment_draft_v3`) with deduplicated writes.
- Older drafts (v1/v2) and removed or renamed fields are migrated or ignored safely on load.
- The `covercraft_*` keys are intentionally not renamed, so existing users keep their drafts.

### 4. Institutional Logo
- Defaults to `/university-logo.svg`.
- Upload a custom SVG, PNG, or JPEG via **Custom Logo** (500 KB limit, saved under `covercraft_institutional_logo_v1`).
- In development (`import.meta.env.DEV`), a "Simulate unconfigured" toggle helps test the empty logo state.

### 5. Isolated Export Engine (`exportUtils.ts`)
- **Offscreen clone**: the cover page is cloned into an invisible container at exact 794×1123 px, so exports are sharp and not affected by CSS `transform: scale()` in the preview.
- **Font inlining**: local `woff2` files are converted to base64 and injected via `fontEmbedCSS`.
- **Memory fallback**:
  - JPG starts at `pixelRatio: 3.125` (~300 DPI), then retries at `2.0`, then `1.5`.
  - PDF starts at `2.5`, then `2.0`, then `1.5`, before being placed on a single A4 jsPDF page.
  - The final quality used is shown in the success message.

---

## Notes & Limitations

- Auto-filled data depends on a third-party community dataset. Always double-check the faculty name, course title, and department before submitting.
- Drafts live only in your browser. Clearing site data or switching devices means starting fresh.
- This is an independent student project and is not an official BRAC University product.

---

## Credits

- Course and faculty data: **Connect Unlocked** by the BRACU community (`usis.eniamza.com`).
- Fonts: Google Fonts (OFL), self-hosted.
- Built with React, Vite, and Tailwind CSS.
