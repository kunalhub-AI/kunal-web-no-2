# AURELIA — Luxury 3D Real Estate, Architecture & Interior Design Suite

An ultra-premium full-stack international architecture, luxury interior design, and real estate management platform uniting:

1. **Cinematic Video & Gold Brand Intro** — Full-screen golden-hour architectural tower & 3D glass prism video intro (`public/videos/intro.mp4`) timed cleanly into an animated champagne-gold **AURELIA** monogram & letter-by-letter reveal, with Skip Intro, Replay Intro, and optional Audio toggle.
2. **Luxury Editorial Public Showcase (`/`)** — Warm travertine beige and deep obsidian dark-mode rhythm featuring an interactive 3D hero sculpture, 6 interactive 3D-tilted service disciplines, live-synced Featured Projects gallery across 7 categories with case-study lightbox, About Us with GSAP ScrollTrigger animated statistics, Why Choose Us, interactive Client Testimonials carousel, WhatsApp concierge integration, global studio map, and a backend-persisted consultation booking form.
3. **Executive Property Management Dashboard (`/dashboard`)** — Dark plum-obsidian command center featuring all 14 operational modules (Dashboard Analytics with Recharts, Properties with Grid/List/Map views, multi-image card carousels, Save Search presets, Bulk Actions, CSV Export, Add/Edit/Delete + real image uploads, Projects, Leads CRM, Offers, Agreements, Calendar, Activities, Contacts & Organizations, Brokers & Agents, Campaigns, Documents, Settings & Role Management, and Help) plus global `⌘K` search, notifications, and mail dispatch.
4. **Full-Stack Backend (`server/`)** — Express 5 + built-in Node SQLite (`node:sqlite`) + JWT authentication + bcrypt password hashing + Multer image uploads + Zod schema validation.

## Getting Started

```bash
npm install
npm run dev
```

- **Public Showcase**: `http://localhost:5173`
- **Executive Property Suite**: `http://localhost:5173/dashboard`
- **API Server**: `http://localhost:4000`

### Default Demo Accounts
- **Admin**: `elena@aurelia-atelier.com` / `Aurelia@2026`
- **Advisor**: `marcus@aurelia-atelier.com` / `Aurelia@2026`
- Or register a new account directly on the `/dashboard` sign-in portal.

### Production Build & Single-Server Start

```bash
npm run build
npm start
```
