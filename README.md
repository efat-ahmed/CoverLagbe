# CoverLagbe?

A fast, offline-capable BRAC University assignment cover page generator with live A4 preview and PDF/JPG export.

**Live App:** [coverlagbe.vercel.app](https://coverlagbe.vercel.app)

---

## Features

- **3-Step Workflow**: Guided flow across *University & Course*, *Assignment & Students*, and *Template & Download* (`Ctrl+Enter` / `Cmd+Enter` to advance).
- **Group Submissions (Up to 6 Students)**: Supports single and group covers with automatic compact layout scaling when 4–6 contributors are added.
- **6 A4 Templates**: Classic Academic, Modern Blue, Minimal Professional, Editorial Style, Geometric Blue, and Premium Formal (794 × 1123 px).
- **Visual Customization**: 6 accent color palettes, 4 typography pairings (self-hosted `.woff2` fonts), border style options, logo size selector, and optional field visibility toggles.
- **Live Interactive A4 Preview**: Zoom, fit-to-screen, fullscreen preview, touch pinch-to-zoom, and direct browser printing (`Ctrl+P` / `Cmd+P`).
- **Quick Course Presets & Custom Fields**: One-click sample presets (`CSE220`, `EEE451 Project`, `BBS Thesis`), dynamic semester quick picks, native date picker helper, and repeatable custom fields (e.g. Lab Group, Room No).
- **High-Resolution PDF & JPG Export**: Renders an isolated 1:1 offscreen clone with embedded fonts into a single-page A4 PDF or ~300 DPI JPG, with automatic pixel-ratio fallback on low-memory devices.
- **Draft Autosave**: Automatically saves and migrates drafts in `localStorage` (`Ctrl+S` / `Cmd+S` for manual save).
- **PWA & Offline Support**: Precaches the app shell, icons, and local fonts via `vite-plugin-pwa` (Workbox) for offline editing and exporting.
- **Custom Logo Upload**: Ships with the BRAC University SVG logo and lets you upload a custom SVG, PNG, or JPEG (up to 500 KB, stored in `localStorage`).
- **Course Title Auto-Fill**: Typing a course code (such as `CSE110` or `CSE110L`) debounces and fills the course title automatically while keeping manual editing available.
- **Faculty Auto-Fill**: Entering a course code and the **first** student's section fills `teacherName`, resolving full names where known and falling back to faculty initials.
- **Manual Override Protection**: Once you manually edit an auto-filled course title or faculty name, it will not be overwritten until you change the course code (or the first student's section, for faculty).
- **Verification Hints**: Displays helper notices under auto-filled fields reminding you to double-check, with stronger warnings when only initials are available or when older/offline data is used.
- **Optional Assignment Title**: **Assignment or Report Title** is optional—all 6 templates omit the title block and rebalance spacing cleanly when left blank.

---

## Tech Stack

| Layer | Package / Tool | Version (`package.json`) |
| --- | --- | --- |
| UI Framework | `react`, `react-dom` | `^19.0.1` |
| Language | `typescript` | `^7.0.2` |
| Bundler & Dev Server | `vite` | `^8.3.0` |
| React Plugin | `@vitejs/plugin-react` | `^6.1.1` |
| Styling | `tailwindcss`, `@tailwindcss/vite` | `^4.3.3` |
| PWA / Offline | `vite-plugin-pwa` | `^2.0.0` |
| PDF Export | `jspdf` | `^4.2.1` |
| Image Export | `html-to-image` | `^1.11.13` |
| Icons | `lucide-react` | `^0.546.0` |

---

## Getting Started

### Prerequisites

- Node.js (v18+) or [Bun](https://bun.sh/) (`bun.lock` is included)

### Setup & Scripts

```bash
# Clone the repository
git clone https://github.com/efat-ahmed/CoverLagbe.git
cd CoverLagbe

# Install dependencies
npm install

# Start the development server on port 3000
npm run dev
```

Available scripts in `package.json`:

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `vite --port=3000 --host=0.0.0.0` | Start local dev server with `/api/*` proxy |
| `npm run build` | `vite build` | Build production bundle into `dist/` |
| `npm run preview` | `vite preview` | Preview the production build locally |
| `npm run lint` | `tsc --noEmit` | Run TypeScript type checking |
| `npm run clean` | `rm -rf dist` | Remove build output |

---

## Project Structure

```text
CoverLagbe/
├── public/
│   ├── fonts/                     # Self-hosted .woff2 academic fonts
│   ├── connect-slim.json          # Bundled offline fallback course/section snapshot
│   ├── manifest.webmanifest       # PWA manifest
│   ├── university-logo.svg        # Default BRAC University logo
│   └── favicon.svg / pwa-*.png    # App icons & OpenGraph assets
├── src/
│   ├── components/
│   │   ├── templates/             # 6 A4 templates + CoverPageRenderer & UniversityLogo
│   │   ├── AdminLogoModal.tsx     # Custom institutional logo modal
│   │   ├── EditorPanel.tsx        # Steps 1 & 2 form, validation & auto-fill triggers
│   │   ├── ExportProgressModal.tsx# PDF/JPG export progress & retry modal
│   │   ├── Footer.tsx             # Footer and author social links
│   │   ├── Header.tsx             # Top bar, logo setup, save draft, quick export
│   │   ├── PreviewPanel.tsx       # Scaled A4 preview, zoom, fullscreen & print
│   │   ├── ResetConfirmModal.tsx  # Form reset confirmation dialog
│   │   ├── StepProgressBar.tsx    # 3-step workflow navigation bar
│   │   └── TemplateGalleryStep.tsx# Step 3 template picker, style options & export
│   ├── config/
│   │   └── constants.ts           # Templates, color palettes, defaults & presets
│   ├── types/
│   │   └── coverPage.ts           # TypeScript types for form & template state
│   ├── utils/
│   │   ├── analytics.ts           # Non-PII GA4 event helpers
│   │   ├── courseData.ts          # Course/faculty normalization, caching & lookup
│   │   ├── exportUtils.ts         # Offscreen clone PDF/JPG export engine
│   │   ├── fontUtils.ts           # Local .woff2 base64 embedding for exports
│   │   ├── logoConfig.ts          # Custom logo localStorage persistence
│   │   └── storage.ts             # Draft autosave & legacy v1/v2 migration
│   ├── App.tsx                    # Root state, step routing & export orchestration
│   ├── index.css                  # Tailwind v4 & local @font-face declarations
│   └── main.tsx                   # App entry point
├── index.html                     # HTML entry, PWA meta tags & GA4 snippet
├── package.json                   # Dependencies and npm scripts
├── vercel.json                    # Vercel rewrites (/api/connect.json -> USIS CDN)
└── vite.config.ts                 # Vite, PWA/Workbox & dev proxy configuration
```

---

## How Auto-Fill Works

- **Data Source**: Powered by [Connect Unlocked](https://usis.eniamza.com/n), fetching current semester section data from `https://usis-cdn.eniamza.com/connect.json`.
- **Same-Origin Proxy (Why It Exists)**: Browsers block direct cross-origin requests to `usis-cdn.eniamza.com` via CORS. CoverLagbe fetches `/api/connect.json` instead, which is proxied by `vercel.json` rewrites in production and `server.proxy` in `vite.config.ts` during local development.
- **Loading Order**: `src/utils/courseData.ts` resolves data in this order:
  1. Fresh `localStorage` cache (`coverlagbe_usis_connect_v1`, 12-hour TTL)
  2. Live fetch from `/api/connect.json` (8-second timeout)
  3. Stale `localStorage` cache (if live fetch fails)
  4. Bundled `public/connect-slim.json` snapshot (last-resort fallback)
  5. `null` (no auto-fill; manual entry always works)
- **Faculty Initials & Full-Name Mapping**: `connect.json` stores faculty initials (such as `MVH` or comma-separated `HKU,TWTI`). `courseData.ts` resolves known initials to full names using an embedded lookup map derived from the older `usisdump.json` (`empShortName` -> `empName`) dataset, and keeps the initials as a fallback when no full name is mapped (ignoring `TBA`).
- **PWA Precache Exclusion**: `public/connect-slim.json` is excluded from Workbox precaching (`globIgnores: ['**/connect-slim.json']` in `vite.config.ts`) so it does not bloat initial PWA installs and is fetched only on demand.
- **Verify Before Exporting**: Course schedules, faculty assignments, and full-name mappings can be incomplete, initials-only, or outdated—especially when served from stale cache or the bundled snapshot. Always double-check auto-filled fields before exporting.
- **Updating the Bundled Snapshot**: There is no automated script in the repository to regenerate `public/connect-slim.json`; it is updated manually when refreshing the offline fallback data.

---

## Deployment on Vercel

1. Ensure `vercel.json` is committed at the repository root so `/api/connect.json` rewrites to `https://usis-cdn.eniamza.com/connect.json`.
2. Connect the repository in Vercel with the default Vite build command (`npm run build`) and output directory (`dist`).
3. After deploying, open `/api/connect.json` on your live domain (for example, `https://coverlagbe.vercel.app/api/connect.json`) and confirm it returns the JSON array cleanly.

---

## Privacy Note

All cover page editing, draft persistence, custom logo storage, and PDF/JPG rendering happen directly in your browser. Form inputs, student IDs, and saved drafts remain in `localStorage` and are never uploaded to a CoverLagbe backend. (Anonymous usage metrics via Google Analytics 4 only record non-PII design/export metadata such as selected template and export format.)

---

## Acknowledgements, Disclaimer & Contributing

- **Acknowledgements**: Course and section data is provided by [Connect Unlocked](https://usis.eniamza.com/n).
- **Disclaimer**: CoverLagbe is an independent student project and is not affiliated with, endorsed by, or officially connected to BRAC University.
- **Author**: Efat ([github.com/efat-ahmed](https://github.com/efat-ahmed))
- **Contributing**: Fork the repository, create a feature branch, verify changes with `npm run lint` and `npm run build`, and open a pull request.
