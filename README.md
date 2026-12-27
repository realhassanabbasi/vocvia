# Vocvia

**Learn the words of a field, then prompt AI like someone who works in it.**

Vocvia is a field-wise vocabulary library that teaches beginners the key terms
of a craft — web design, AI agents, graphic design, marketing, animation,
3D modeling, robotics, game development, prompt engineering, and more — so
they can describe what they want precisely, especially when prompting AI
tools. Knowing the right word is the difference between "make it look nice"
and a prompt that actually gets the result.

**Live site:** https://vocvia-showcase-2026.tabtest131.workers.dev

## What's inside

- **10,337 terms** across the original fields, six expanded fields (1,000+
  terms each), and 13 practical-skill areas.
- **Terms** — ranked alias/fuzzy search; results load progressively (12 at a
  time) instead of dumping the whole catalogue. Each term note follows one
  plain-language layout: meaning, everyday example, field example, and three
  copyable prompts.
- **Fields** — browse vocabulary by discipline.
- **Prompts** — ready-to-copy prompt ideas for terms and fields (writing,
  design, photography, video, SEO, development).
- **Map & Paths** — topic links and curated learning paths.
- **Practice** — short quizzes; progress and saved notes stay in your browser.
- **Saved** — bookmark term notes and export them.

The catalogue (~12 MB of term data) loads on demand, so first paint stays
fast. The design uses two type families (Fraunces + Inter), a navy/teal/white
token system with light and dark themes, and reduced-motion support.

## Tech

- **Frontend:** vanilla HTML/CSS/JS, no framework, no build step
  (`public/index.html`, `public/assets/app.css`, `public/assets/app.js`).
  Three.js powers the hero visual.
- **Backend:** a single Cloudflare Worker (`src/worker.js`) serving the
  static assets plus a same-origin, consent-aware email-signup endpoint.
- **Database:** Cloudflare D1 (`vocvia-signups`), schema in `migrations/`.
  The Worker exposes no public signup-read endpoint and does not log email
  addresses. No analytics service is used.
- **Data pipeline:** Python scripts in `scripts/` build, enrich, and validate
  the term catalogue from the seed glossaries in `data/seeds/revised/`.

## Project structure

```
public/
  index.html              app shell (Desk, Terms, Fields, Prompts, Map,
                          Paths, Practice, Saved)
  assets/
    app.css               design system, light/dark themes
    app.js                search, term notes, prompts, paths, practice,
                          saved notes, local progress
    vocvia-terms*.js      ordered static catalogue chunks (loaded on demand)
    three.min.js          hero visual
    vocvia-*.png          wordmark and icon variants
src/worker.js             Cloudflare Worker: assets + /api signup endpoint
migrations/               D1 schema
data/
  practical-skills.json   curated practical-skill areas and topics
  seeds/revised/          validated seed glossaries + source notes
scripts/                  catalogue build / enrich / validate tooling
wrangler.jsonc            Worker + D1 configuration (fill in your own ids)
```

## Run and deploy

You need a free Cloudflare account and Node.js.

```sh
# 1. Create the D1 database and paste the printed id into wrangler.jsonc
npx wrangler d1 create vocvia-signups

# 2. Apply the schema
npx wrangler d1 migrations apply vocvia-signups --remote

# 3. Deploy (also fills in your account_id in wrangler.jsonc)
npx wrangler deploy
```

For local development:

```sh
npx wrangler dev
```

To rebuild the term catalogue chunks after editing seed data:

```sh
python3 scripts/build_terms.py
```

## Roadmap

- **Vocvia Pro** — subscriptions for deeper field libraries and saved
  learning paths.
- **Prompt-enhancement API** — field-specific vocabulary injected into your
  prompts automatically, so beginners prompt like practitioners.
- More fields and languages, starting with the ones beginners ask for most.

## License

[MIT](LICENSE)
