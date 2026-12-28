# Vocvia

**Learn the words of a field, then prompt AI like someone who works in it.**

Vocvia is a field-wise vocabulary library that teaches beginners the key terms
of a craft — web design, AI agents, graphic design, marketing, animation,
3D modeling, robotics, game development, prompt engineering, and more — so
they can describe what they want precisely, especially when prompting AI
tools. Knowing the right word is the difference between "make it look nice"
and a prompt that actually gets the result.

[Live preview (owner sign-in)](https://vocvia-touch-preview.vexcort-2992.chatgpt.site) · [Current mobile screenshots](docs/Vocvia-mobile.jpg)

The [original showcase](https://vocvia-showcase-2026.tabtest131.workers.dev) is a separate, earlier deployment. To publish the current version at a public `workers.dev` address, connect this repository to Cloudflare using the instructions below. The `main` branch contains the complete current website, including its local images, fonts, vocabulary data and learning tools.

## Interface preview

![Vocvia homepage with a speaker, microphones and vocabulary search](docs/Vocvia-home.jpg)

<details>
<summary>Mobile homepage in both themes</summary>

![Vocvia header and home search in light and dark modes, alongside the study quiz](docs/Vocvia-mobile.jpg)

</details>

## What's inside

- **Word of the day** — flip between a definition and an example. Save the word or open the full note.
- **Study tools** — answer a question on Home, resume a path, explore a concept map or try a prompt.
- **15,879 terms** across 19 fields. Search from Home or open a field to
  see its vocabulary. Press `/` to focus search or select the die to open a random term.
- **Terms** — browse by initial, search names and aliases, and filter by field
  topic or saved status. Each results page shows 12 more words. Use the bookmark
  to save a word directly. Notes show meaning, examples and connections before
  an expandable set of prompts.
- **Fields** — swipe through the featured cards or use the left and right arrow keys.
  Open the center card to see its terms. In the full directory, switch
  between illustrated covers and a list with example terms. Your layout choice
  is saved in this browser. On phones, pull the handle at the top of a term note down to close it.
- **Prompts** — ready-to-copy prompt ideas for terms and fields (writing,
  design, photography, video, SEO, development).
- **Map & Paths** — topic links and curated learning paths.
- **Quick quiz** — answer up to five questions across fields or from your saved
  words. Review the examples and retry only the questions you missed.
- **Saved** — bookmark term notes and export them.

Saved and learned terms are keyed by field and name. Older bookmarks that
only contain a name move to the first matching entry in catalogue order.
Learning paths use the first unlearned step, including when you study out of order.

Home uses a small daily selection and field counts. Search and study load
the full catalogue in parallel, check each packed part and offer a retry after a
failed request. Older browsers without gzip streams use the source chunks.
 The interface uses locally
hosted DM Sans, a custom Vocvia wordmark and the original seated speaker artwork. It supports
light and dark themes with subtle teal accents, keyboard navigation and reduced motion. The dark theme
uses a separate pearl-suit portrait. Each Practical skills term has its own
diagram. Other words without a dedicated diagram use a short letter mark.

On desktop, the hero scales with the window height to keep search visible.
As you scroll, the wordmark and speaker zoom out at different speeds. The centered
header stays pinned and takes on a frosted background as you scroll. Its logo
and menu remain opaque in both themes. The translucent search bar places suggestions
above or below the input to keep them clear of the header. The footer
keeps the social links and a shortcut back to the top. Browsers
with scroll timelines also move the photos inside field covers. Navigation
uses a short crossfade and keeps the header in place. Enable reduced motion on your device
to skip the animations.

## Tech

- **Frontend:** vanilla HTML/CSS/JS, no framework, no build step
  (`public/index.html`, `public/assets/guide.css`, `public/assets/app.js`).
- **Backend:** a single Cloudflare Worker (`src/worker.js`) serving the
  static assets plus optional verified email signup.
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
    shelf.json            daily words, field counts and part hashes
    catalogue-*.bin       gzip-compressed JSON
    vocvia-terms*.js      source chunks and compatibility fallback
    subject-no-bg.webp    original speaker artwork
    speaker-pearl.webp    speaker artwork for dark mode
    term-icons.js         word-specific SVG diagrams
    editions-*.webp       two cover sheets for all 19 fields and study tools
    vocvia-icon.png       browser and home screen icon
    vocvia-wordmark.png   header logo
    dm-sans.woff          local font (see dm-sans-LICENSE.txt)
src/worker.js             Cloudflare Worker: assets + /api signup endpoint
migrations/               D1 schema
data/
  practical-skills.json   curated practical-skill areas and topics
  seeds/revised/          validated seed glossaries + source notes
scripts/                  catalogue build / enrich / validate tooling
wrangler.jsonc            ready-to-deploy static Workers configuration
wrangler.signup.jsonc     optional Worker + D1 configuration
```

## Run and deploy

For a static preview, serve the public directory over HTTP. The core learning
tools run entirely in the browser.

```sh
python3 -m http.server 8000 --directory public
```

### Public Cloudflare Workers deployment

Deploy the existing repository without any database or API credentials for the learning features. The default `wrangler.jsonc` serves the complete `public/` directory and enables a public Workers subdomain.

1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) and navigate to Workers & Pages.
2. Create a Worker using the GitHub import option. Select this existing repository (`realhassanabbasi/vocvia`) and production branch `main`.
3. Use `vocvia` as the Worker name, leave the build command empty, and set the deploy command to `npx wrangler deploy`.
4. Deploy and open the public `workers.dev` URL shown in your dashboard. Future pushes to `main` can automatically update the connected Worker.

Alternatively, deploy from an authenticated Wrangler session in a clone of the repository:

```sh
npx wrangler login
npx wrangler deploy
```

See the [Cloudflare Git integration guide](https://developers.cloudflare.com/workers/ci-cd/builds/) for details. The exact live address depends on the account’s Workers subdomain. The public deployment does not require the optional signup backend.

### Optional email signup

The static preview has no signup backend. In the Worker, configure D1, an
EMAIL sending binding, a SIGNUP_LIMIT rate limiter, SIGNUP_FROM and the exact
HTTPS SIGNUP_ORIGIN before enabling signup. Missing bindings keep it off.
Run the database migrations before serving requests. The Worker accepts a
same-origin JSON request at `/api/subscribe` with email, updates set to true
and an optional promotions flag. Only a confirmation submitted from the email
link activates or changes a subscription. The link expires after 15 minutes.
Expired pending records are cleared on subsequent signup requests.
The site has no email form. No messages are sent by the tests.

For a separate signup-enabled Worker, set the database ID in `wrangler.signup.jsonc` (and your account ID if needed). This configuration uses a separate name (`vocvia-signup`) so the public learning site can remain unchanged.

```sh
# 1. Create the D1 database and paste the printed id into wrangler.signup.jsonc
npx wrangler d1 create vocvia-signups

# 2. Apply the schema
npx wrangler d1 migrations apply vocvia-signups --remote --config wrangler.signup.jsonc

# 3. Deploy the optional signup Worker
npx wrangler deploy --config wrangler.signup.jsonc
```

For local development:

```sh
npx wrangler dev
```

To rebuild the term catalogue chunks after editing seed data:

```sh
python3 scripts/build_terms.py
node scripts/pack-catalogue.cjs
```

## Regression checks

Use Node 24 for the catalogue and in-memory SQLite checks.

```sh
node --test tests/vocvia.test.mjs
```

To run the interaction checks, copy the public directory into a temporary folder,
add the test page, then open `/browser.html` on the local server. The fixture
uses isolated progress and simulates one interrupted download.

```sh
preview=$(python3 tests/prepare-preview.py)
python3 -m http.server 8001 --directory "$preview"
```

The current frontend has passed 103 browser checks, including search, study tools,
responsive layouts and the pinned glass header in both themes. The four Node
regression tests verify catalogue parity and the optional signup backend.

## Roadmap

- **Vocvia Pro** — subscriptions for deeper field libraries and saved
  learning paths.
- **Prompt-enhancement API** — field-specific vocabulary injected into your
  prompts automatically, so beginners prompt like practitioners.
- More fields and languages, starting with the ones beginners ask for most.

## License

[MIT](LICENSE)
