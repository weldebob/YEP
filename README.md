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
