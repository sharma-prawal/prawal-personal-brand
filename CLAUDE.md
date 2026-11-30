# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server (http://localhost:5173, also bound to 0.0.0.0)
npm run build      # Client build to dist/, SSR build to dist-ssr/, then pre-render every route (scripts/prerender.mjs)
npm run preview    # Preview production build
npm run screenshots # Capture Playwright screenshots (scripts/capture-screenshots.mjs)
```

No test suite is configured. Type-checking is not set up — rely on runtime validation in the browser.

## Architecture

Single-page React app (React 19, Vite, React Router v7, Tailwind CSS v3, Framer Motion). All routing is client-side with `<Routes>` in `src/App.jsx`. The only backend is one Vercel function, `api/chat.js`, which proxies the assistant's Groq chat completions so the key stays on the server.

**Everything lives in `src/App.jsx`** — all page components (`ExecutivePage`, `JourneyPage`, `AwardsPage`, `CertificationsPage`, `AIProjectsPage`, `ConferencesPage`, `HighlightsPage`, `RecommendationsPage`) plus shared layout components (`AppShell`, `Reveal`, `MotionGroup`, `MotionCard`, `ProofImage`, etc.) are defined inline in this one ~4000-line file. The only lazy-loaded component is `AIBrandChatbot`.

**Data layer** — all content is static JS in `src/data/`:
- `profile.js` — personal info, experience, awards, skills, impact highlights, leadership notes, signature framework
- `showcase.js` — AI portfolio projects, executive principles, journey principles, leadership operating system, route metadata
- `mediaAssets.js` — award images, conference images, highlights, profile portrait (referenced by filename key)
- `certificationAssets.js` — certification badge assets
- `imageMetadata.js` — `imageSrc()`, `imageAlt()`, `imageCaption()` helpers that map image keys to paths

**Static assets** — `public/` contains downloadable PDFs (`prawal-sharma-executive-profile.pdf`, `ai-engineering-leadership-framework.pdf`) and the standalone HTML versions of those documents. Images are under `Assets/`.

**AI chatbot** — `AIBrandChatbotFallback` renders a skeleton while the real `AIBrandChatbot` loads. The chatbot POSTs to `/api/chat` (`api/chat.js`), which adds the Groq key and streams Groq's SSE response back. It only forwards the model ids in `GROQ_MODELS` (`src/lib/groqModels.js`), caps `max_tokens` and rejects bodies over 1 MB. The key is the server-only env var `GROQ_API_KEY` — set it in the Vercel project, and in `.env.local` for local work (`npm run dev` / `npm run preview` mount `api/chat.js` through the `api-chat` middleware in `vite.config.js`). Never give it a `VITE_` prefix: Vite inlines `VITE_` variables into the public bundle. The build only inlines `__CHAT_LIVE__` (whether `GROQ_API_KEY` was set), which picks the "live" vs "sandbox" badge. It has access to all profile/media data for context-aware answers.

**Motion system** — shared animation constants (`premiumEase`, `exitEase`, `fadeUp`, `stagger`, `itemReveal`, `cardHover`, `tapPress`, `viewportReveal`) defined at module level. `useReducedMotion()` gates all animations. `<Reveal>` wraps scroll-triggered fade-in; `<MotionGroup>` wraps stagger containers.

**Fonts** — Newsreader, IBM Plex Sans and IBM Plex Mono are self-hosted through `@fontsource` packages imported in `src/main.jsx` (the site's own pages make no Google Fonts request). `scripts/prerender.mjs` preloads the Latin Newsreader and Plex Sans 400 files in every page. The homepage portrait uses its WebP copies (`/thumbs/...`, `HERO_PORTRAIT_SIZES` in `ExecutivePage.jsx`); React 19 emits the preload for that `fetchPriority="high"` image itself, so don't add another.

**Light and dark themes** — colours are CSS custom properties in `:root` (`src/styles.css`); `src/theme-dark.css` overrides them under `:root[data-color-scheme="dark"]`. Light is the default for every visitor, whatever their system setting. An inline script in `index.html` applies a stored dark choice (`color-scheme` in localStorage) before first paint, and `ThemeToggle` (`src/components/ThemeToggle.jsx`) in the header switches and stores it. New colours go in as tokens, never literals; that includes SVG fills (use `var(--diagram-*)`, `rgba(var(--ink-rgb), …)` etc.). The system-flow diagrams are inlined with `?raw` so their `var()` colours resolve — do not switch them back to `<img>`.

**Content-Security-Policy** — `vercel.json` sends it as an enforced `Content-Security-Policy`: a resource it does not allow is blocked, so check the browser console after adding anything that loads from elsewhere. It allows only this origin plus Google Fonts (styles, fonts; only the standalone documents in `public/` and the ones `shared.jsx` writes into new windows still use them) and Formspree (`connect-src`, the assistant's message form). Inline scripts are allowed by SHA-256 hash only; `scripts/prerender.mjs` fails the build if an inline script in `index.html` no longer matches a hash in `vercel.json` and prints the new one. No inline event handlers (`onclick="…"`), including in the documents `shared.jsx` writes into new windows: those windows inherit the policy. A new third-party origin needs adding to the policy. `npm run preview` sends the same site-wide headers.

**Pre-rendering** — `npm run build` renders every known route to its own static HTML (`dist/<route>/index.html`) with `src/entry-server.jsx` + `scripts/prerender.mjs`. The route list and per-route `<title>` come from `prerenderRoutes()` in `src/data/routes.js` (case studies are derived from `aiProjectsWithSlugs` / `professionalCasesWithSlugs`). `src/main.jsx` preloads the current route's page module, then `hydrateRoot`s the pre-rendered HTML (or `createRoot`s when `#root` is empty, as in dev and `404.html`, or when the visitor prefers reduced motion). Anything that reads `window`, `matchMedia` or the clock must do it in an effect, or hydration will not match. `npm run preview` serves those files the way Vercel does (the `prerendered-pages` plugin in `vite.config.js`); without it, every route got the homepage's HTML and threw React error #418 locally.

**Deployment** — Vercel (`.vercel/project.json`), which runs `npm run build` itself and deploys `api/` as serverless functions. `GROQ_API_KEY` must be set in the project's environment variables (Production, and Preview if wanted); changing it needs a redeploy. `vercel.json` has no SPA rewrites: Vercel serves the pre-rendered files and falls through to `dist/404.html` (the empty app shell) with a real 404 for any other path. `/references` is a Vercel redirect to `/recommendations`.

## Key conventions

- Image references use string keys resolved through `imageMetadata.js` helpers — do not reference image paths directly.
- The `generateATSResume()` function in `App.jsx` builds a complete HTML resume in a new tab and auto-triggers `window.print()` for PDF save — it does not hit any server.
- `projectSlug()` and the `aiProjectsWithSlugs` / `professionalCasesWithSlugs` arrays derive URL slugs at module load time — keep project names stable or update all slug-dependent routes together.
- ngrok tunnels are explicitly allowed in `vite.config.js` for external preview during development.
