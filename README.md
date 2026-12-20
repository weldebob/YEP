# Your Expat Partner — website

Plain HTML/CSS/JS. No build step. Open `index.html` in a browser, or
serve the folder with any static server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## File map

```
index.html      Home
services.html   Services (families + employers)
about.html      About
contact.html    Contact form

css/
  tokens.css    ALL design choices live here — colors, fonts, sizes,
                spacing, shadows, radii. Edit this file to restyle.
  styles.css    Layout + components. Uses tokens only — no hard-coded
                colors or sizes.

js/
  main.js       Renders the shared header + footer + nav into every
                page. Edit nav links and footer content here once;
                every page picks it up.

images/         Place your photos here. Replace the placeholder SVGs
                with real images using the same filenames:
                  hero.svg, about.svg, families.svg, employers.svg
                (JPG/PNG/WebP also fine — just update the src=).
```

## How to change things

| I want to change…              | Edit…                                 |
| ------------------------------ | ------------------------------------- |
| Brand colors                   | `css/tokens.css` → `--color-*`        |
| Heading or body font           | `css/tokens.css` → `--font-heading` / `--font-body` (also update `<link>` in each HTML `<head>`) |
| Heading sizes                  | `css/tokens.css` → `--fs-h1` etc.     |
| Spacing scale                  | `css/tokens.css` → `--space-*`        |
| Nav links / footer             | `js/main.js` → `NAV_LINKS` array + footer template |
| Page copy                      | the relevant `*.html` file            |
| Images                         | drop files in `images/` (keep names)  |

## Design tokens — at a glance

The whole visual system is defined as CSS custom properties in
`css/tokens.css`:

- **Color** — primary teal, accent coral, warm off-white background.
- **Heading font** — Playfair Display (serif).
- **Body font** — Inter (sans-serif).
- **Type scale** — modular (~1.25 ratio), responsive on small screens.
- **Spacing** — single scale from 4px to 128px.
- **Radii** — small, medium, large, and pill (for buttons).
- **Shadows** — three elevations.

If you ever find yourself writing a color, font, or size inline,
add a token first.

## AI-first parts

```
facts/facts.md   The ONLY source of answers. Each fact is tagged
                 [approved] [draft] [open] or [held]; only [approved] is served.
lib/facts.js     Reads facts.md (generic, reusable for other sites).
lib/answer.js    Answering core: Claude answers from approved facts only.
lib/site.js      Site name, URL and contact email (the only site-specific file).
api/ask.js       POST /api/ask: the Ask box on the home page (js/ask.js).
api/mcp.js       /mcp: read-only MCP server so people's own assistants
                 (Claude, ChatGPT) can read the approved facts.
api/facts.js     /facts.json and /llms.txt for crawlers and assistants.
vercel.json      Functions run in Frankfurt (fra1).
```

The assistant never books, sends or stores anything. A price question ends in a
pre-filled email the visitor sends themselves.

Vercel environment variables: `ANTHROPIC_API_KEY` (required), `ASK_MODEL`
(optional, default `claude-opus-5-5`), `SITE_URL` (optional).

Tests: `npm test`.
