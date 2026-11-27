# Architecture

```
                ┌─────────────────────────── Hub (this repo, Lovable-compatible) ─────────────────────────┐
Studio / owner  │  Website editor (Puck) · Content Studio · Brand Kit · Template Shop · Settings/Team      │
 / editor  ───▶ │  src/site/components.tsx = the section library (one schema for editor, AI and renderer)  │
                └──────────────┬──────────────────────────────────────────────┬───────────────────────────┘
                               │ Supabase (RLS per workspace)                  │ ai-assist edge function
                               ▼                                               ▼
                 workspaces · pages (drafts) · site_releases · content     Claude API (key server-side only)
                               │
                               ▼  published release + published content
                ┌──────────── Public renderer (next milestone: Next.js on Vercel) ────────────┐
Visitors  ───▶  │ hostname → workspace → live release → same section library → HTML           │
                └─────────────────────────────────────────────────────────────────────────────┘
```

## Key decisions

- **One section library.** Every site, template and custom build uses the components in `src/site/components.tsx`. Sections read colors, fonts and corners from the brand kit as CSS variables, so one brand-kit change restyles the whole site. Custom client sections register in the same library; there is no separate codebase per client.
- **Pages are data, not code.** Each page is JSON (Puck `Data`): a list of sections and their settings. The editor, the AI and the renderer all read and write that same JSON.
- **Drafts vs. releases.** Edits change drafts. Publishing takes an immutable snapshot (pages + brand kit). Rollback points the live site at an older snapshot. Content Studio items marked "Published" appear on the live site straight away, like a CMS.
- **Design locks.** Studio designers can lock a section. Other roles can still change its words and photos, but can't move, delete or restyle it (`resolvePermissions` / `resolveFields` in the config).
- **Safe AI.** The AI only proposes plain-text changes to whitelisted fields (`AI_EDITABLE`). Results are validated on the server and again in the browser, shown as a before/after, and applied to the draft only after the user approves. The AI never publishes and never writes code.
- **Ownership.** Clients own their domain, content, photos and brand assets, all exportable. The engine and section library are licensed to them.

## Roadmap (from the scope doc)

1. ✅ Hub, editor, brand kit with font uploads, content studio, templates, roles, locks, publish/rollback, AI flows (demo storage)
2. Supabase persistence + sign-in + Storage uploads (replace `src/lib/store.tsx`)
3. Public renderer on Vercel: subdomains, custom domains, HTTPS, sitemap, SEO
4. Stripe: hosting plans, template purchases, usage limits
5. Media library, redirects, analytics, WordPress import
