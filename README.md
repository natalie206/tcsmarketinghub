# Marketing Hub for Travel Creators

A website builder, content studio and brand hub for travel creators, built for three ways to start:

- **Custom build:** the studio designs the site here, then hands it over to the client.
- **Template:** pick a design from the Template Shop; the client's brand kit applies on install.
- **From scratch:** a blank page with the full section library.

Whichever way a site starts, the client gets the same hub: a visual editor, AI editing in their brand voice, a content studio, and a brand kit with uploaded fonts, colors and logo.

## What's in this version

| Tab | What it does |
|---|---|
| **Overview** | Site status, content counts and a launch checklist |
| **Website** | Pages, drag-and-drop editor (Puck), drafts, preview, publish, version history and rollback |
| **Content Studio** | Articles & guides (idea → draft → ready → published), destinations, affiliate links, social planner. Published content fills website sections automatically |
| **Brand Kit** | Colors, Google or uploaded fonts (.woff2/.woff/.ttf/.otf), logo, corner style and brand voice, with a live preview |
| **Template Shop** | Three original starter templates with full-page previews |
| **Settings** | Site address, custom domain, team roles (studio / owner / editor) and client handoff |

**Roles:** studio designers can lock sections. On a locked section, clients can change the words and photos but can't move, delete or restyle it. Editors save drafts; owners publish.

**AI:** "AI edit" rewrites the selected section, "Draft with AI" writes articles from your notes, and "Suggest captions" writes social posts. All of it goes into drafts only. The AI runs in a server function (`supabase/functions/ai-assist`), so no API key ever reaches the browser.

## Demo mode vs. connected

Without a backend, the hub runs in **demo mode**: data is saved in your browser and a "Viewing as" switcher stands in for sign-in. Each piece switches on as you connect it. See **[docs/SETUP.md](docs/SETUP.md)**.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:8080.

## Stack

Vite + React + TypeScript + Tailwind (shadcn conventions, Lovable-compatible) · Puck visual editor · Supabase (auth, Postgres with Row Level Security, storage, edge functions) · Claude API for the AI assistant. The architecture and the roadmap are in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.
