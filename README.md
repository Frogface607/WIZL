# WIZL — with love

WIZL is a cannabis field guide and pocket companion for adults.

The product combines:

- The Book with more than 3,000 strain reference pages
- strain discovery by name, personal ratings, and optional photo lookup
- private field notes, ratings, moods, favorites, and a personal taste trail
- Ask WIZL for concise educational guidance
- the WIZL character, lore, and serialized world

WIZL does not sell cannabis, arrange purchases, or claim that a flower photo can prove strain identity or potency.

## Product state

- Core web app: free
- Account sync: not active
- Field-note storage: browser local storage on the current device
- AI reads: five per device per day, with a best-effort server network limit
- The Book, personal journal and companion are free; no checkout or subscription.
- Private Atlas: optional place names on device; there is no public shop directory

## Stack

- Next.js 16, React 19, TypeScript, Tailwind CSS 4
- Bundled catalog: src/data/published-book.json preserves 3,123 published WIZL reference IDs. Search, journal, sitemap and strain pages need no database account, connection or env vars. The snapshot is served with the release; optional recovery tooling is not part of the build.
- Direct OpenAI Responses API for Ask WIZL and optional AI lookups. Set the server-only OPENAI_API_KEY. OPENAI_CHAT_MODEL and OPENAI_SCAN_MODEL override the default gpt-4.1-mini.
- Vercel for hosting and aggregate product analytics

## Local development

1. Install dependencies with npm ci.
2. Only AI needs a server-side key in .env.local. Run npm run verify:book-data to validate the bundled catalog.
3. Start with npm run dev.
4. Run npm run verify:journal (Node 22.6+), npm test and npm run lint before committing.
5. Run npm run build for the production build.

Open http://localhost:3000 after starting the development server.

## Key documents

- docs/gtm-launch-strategy.md — launch, positioning, monetization, Bangkok plan
- docs/launch-readiness.md — current audit and launch gates
- docs/wizl-brand-kit.md — world, character, voice, and visual rules
- content/content-plan.md — canonical 30-day editorial plan
- content/launch-publishing-kit.md — ready-to-publish launch packet
- WIZL-BIBLE.md — product and architecture context

Production: https://wizl.space
