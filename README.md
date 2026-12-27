# Vocvia

**Learn the words of a field, then prompt AI like someone who works in it.**

Vocvia is a field-wise vocabulary library that teaches beginners the key terms
of a craft — web design, AI agents, graphic design, marketing, animation,
3D modeling, robotics, game development, prompt engineering, and more — so
they can describe what they want precisely, especially when prompting AI
tools. Knowing the right word is the difference between "make it look nice"
and a prompt that actually gets the result.

**Live site:** https://vocvia-showcase-2026.tabtest131.workers.dev

## Interface preview

![Vocvia homepage with a speaker, microphones and vocabulary search](docs/Vocvia-home.jpg)

<details>
<summary>Mobile homepage in both themes</summary>

![The speaker, daily flashcard, study tools and footer on mobile](docs/Vocvia-mobile.jpg)

</details>

## What's inside

- **Word of the day** — flip between a definition and an example. Save the word or open the full note.
- **Study tools** — take a quiz, follow a learning path, explore a concept map or try a prompt.
- **15,879 terms** across 19 fields. Search from Home or open a field to
  see its vocabulary. Press `/` to focus search or select the die to open a random term.
- **Terms** — browse by initial, search names and aliases, and filter by field
  or saved status. Results load progressively (12 at a
  time) instead of dumping the whole catalogue. Each term note follows one
  plain-language layout: meaning, everyday example, field example, and three
  copyable prompts.
- **Fields** — swipe through the featured cards or use the left and right arrow keys.
  Open the center card to see its terms. In the full directory, switch
  between illustrated covers and a list with example terms. Your layout choice
  is saved in this browser. On phones, pull the handle at the top of a term note down to close it.
- **Prompts** — ready-to-copy prompt ideas for terms and fields (writing,
  design, photography, video, SEO, development).
- **Map & Paths** — topic links and curated learning paths.
- **Practice** — short quizzes; progress and saved notes stay in your browser.
- **Saved** — bookmark term notes and export them.

The catalogue loads in chunks as you browse. The interface uses locally
hosted DM Sans, a custom Vocvia wordmark and the original seated speaker artwork. It supports
monochrome light and dark themes, keyboard navigation and reduced motion. The dark theme
uses a separate pearl-suit portrait. Each Practical skills term has its own
diagram. Other words without a dedicated diagram use a short letter mark.

On desktop, the hero scales with the window height to keep search visible.
As you scroll, the wordmark and speaker zoom out at different speeds. The centered
header slides away on downward scroll and returns on upward scroll. The footer
keeps the social links and a shortcut back to the top. Browsers
with scroll timelines also move the photos inside field covers. Navigation
uses a two-sided page turn where View Transitions are available, with a
single-page entrance on older browsers. Enable reduced motion on your device
to skip the animations.

## Tech

- **Frontend:** vanilla HTML/CSS/JS, no framework, no build step
  (`public/index.html`, `public/assets/guide.css`, `public/assets/app.js`).
- **Backend:** a single Cloudflare Worker (`src/worker.js`) serving the
  static assets plus a same-origin, consent-aware email-signup endpoint.
  The interface does not collect email addresses.
- **Database:** Cloudflare D1 (`vocvia-signups`), schema in `migrations/`.
  The Worker exposes no public signup-read endpoint and does not log email
  addresses. No analytics service is used.
- **Data pipeline:** Python scripts in `scripts/` build, enrich, and validate
  the term catalogue from the seed glossaries in `data/seeds/revised/`.

## Project structure

```
public/
  index.html              app shell (Home, Terms, Fields, Prompts, Map,
                          Paths, Practice, Saved)
  assets/
    guide.css             responsive layout and themes
    app.js                search, term notes, prompts, paths, practice,
                          saved notes, local progress
    vocvia-terms*.js      ordered static catalogue chunks (loaded on demand)
    subject-no-bg.webp    original speaker artwork
    speaker-pearl.webp    speaker artwork for dark mode
    term-icons.js         word-specific SVG diagrams
    editions-*.webp       two cover sheets for all 19 fields and study tools
    vocvia.svg            brand icon
    dm-sans.woff          local font (see dm-sans-LICENSE.txt)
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
