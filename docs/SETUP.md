# Setup: from demo mode to a real platform

## 1. Open it in Lovable (optional)

1. In Lovable, create a project and connect it to GitHub using this repository (`natalie206/tcsmarketinghub`). If Lovable only offers to create a new repository, create it, then push this code into it.
2. Lovable syncs both ways: its edits commit to `main`, and commits pushed here appear in Lovable.
3. The app already uses Lovable's stack (Vite, React, TypeScript, Tailwind, shadcn conventions), so it opens without changes.

Tip: do the heavy building here in GitHub and use Lovable for visual tweaks, which saves Lovable credits.

## 2. Connect Supabase

1. Create a Supabase project (or connect one from Lovable's Supabase integration).
2. Run `supabase/migrations/0001_init.sql` (`supabase db push`, or paste it into the SQL editor).
3. Create a private Storage bucket named `media` for images, fonts and logos.
4. Add to `.env.local` (or Lovable's environment settings):
   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

**Next build step:** replace the browser storage in `src/lib/store.tsx` with Supabase queries and add sign-in. The functions in the store map one-to-one to the tables in the migration.

## 3. Turn on the AI assistant

1. Get an Anthropic API key from https://console.anthropic.com.
2. Deploy the function and set the key as a server secret (never in the frontend):
   ```bash
   supabase functions deploy ai-assist
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   ```
3. The function only answers signed-in users. To test before sign-in exists, set `AI_ALLOW_ANONYMOUS=true` temporarily. Anyone with your site URL could then use your AI credits, so turn it off afterwards.

The function uses Claude Opus 5.5 with structured JSON output. Refusal fallback is switched on: if a safety check declines a request, Anthropic retries it on a fallback model automatically.

## 4. Hosting and custom domains (next milestone)

Live sites are served by a separate public renderer (Next.js on Vercel) that reads published releases. See docs/ARCHITECTURE.md. Domain verification and HTTPS come from Vercel's domains API at that stage.
