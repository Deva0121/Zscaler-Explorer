# Zscaler Zero Trust Explorer

Interactive isometric explorer: 22 modules, fault and mode presets, a Live Desk checklist and an Interview Hub.
React + TypeScript + Vite. No backend. Diagrams are DOM and inline SVG, no canvas.

## Run

```
npm install
npm run dev            # local development
npm run check          # content and diagram-layout checks
npm run build          # static site in dist/
npm run build:single   # one self-contained HTML file in dist-single/
```

`wrangler.jsonc` (Cloudflare), `vercel.json` (Vercel) and `netlify.toml` (Netlify) send every path to `index.html`, so `/zscaler-interview-hub` works on each host.

On Cloudflare use build command `npm run build` and deploy command `npx wrangler deploy`. Do not add a `_redirects` file with `/* /index.html 200`: Cloudflare rejects it as a loop.

## Links

| View | Static site | Single file |
| --- | --- | --- |
| Interview Hub | `/zscaler-interview-hub` | `#zscaler-interview-hub` |
| Module, scenario, step | `/?m=M15&scenario=A&step=2` | `#m15-a-2` |

## Mobile app

The site is an installable web app (PWA) for Android, iPhone and desktop.

- **Android (Chrome):** open the site and tap INSTALL in the header, or use the browser menu.
- **iPhone and iPad (Safari):** Share, then Add to Home Screen.
- After the first visit it works offline. A new deployment is picked up the next time the app opens with a connection.
- Files: `public/manifest.webmanifest`, `public/sw.js`, `public/icons/`, `src/lib/pwa.ts`, `src/components/layout/MobileBar.tsx`.
- The service worker runs only in production builds, so test it with `npm run build` and `npm run preview`.

## Add a module

Create `src/data/modules/m23.ts` with a default export of type `ModuleDefinition`. It is picked up automatically, with its topology, sequence view, log table, inspector and search entries.

- Nodes sit on a lattice: `c` is the column, `h` is the half-row. Neighbours that differ by one in both sit on a true 30 degree axis.
- `s(...)` is a step, `e(...)` an event, `fault(...)` and `mode(...)` are presets. See `src/data/dsl.ts`.
- `npm run check` reports missing callouts, unknown nodes and links that run through another device.

## Sources checked on 19 December 2026

- Policy order: Zscaler Help, "Understanding Policy Enforcement"
- Certifications: Zscaler certification brochure and Candidate Handbook 2026
- Privileged access (M11, M22): Zscaler Help, "Understanding Privileged Remote Access" and the PRA step-by-step guide. CyberArk (Idira) Docs, "Learn about secure infrastructure access", system requirements, settings and SSH CA key pages
- GRE limits: Zscaler Help, GRE best practices. ZPA Private Service Edge sizing: Zscaler Help, VMware deployment guide

Everything else is general product knowledge and should be checked against the current Zscaler documentation before production use.

Independent study tool, not affiliated with or endorsed by Zscaler, Inc., CyberArk or Palo Alto Networks. Users, addresses and log rows are invented.
