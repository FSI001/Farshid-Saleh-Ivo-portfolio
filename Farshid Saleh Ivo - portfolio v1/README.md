# Farshid Saleh Ivo — portfolio

A small static portfolio, hand-written in HTML, CSS and JavaScript. No build step,
no framework, no dependencies to install. Netlify serves the folder as-is and runs
one Function for the live YouTube subscriber counts. Fonts and icons are served from
this folder too, so a page load makes no third-party requests — the only external
service is Formspree, when the contact form is submitted.

## Deploying to Netlify

1. Drag this folder into Netlify (or connect the Git repository).
2. Build command: leave empty. Publish directory: `.`
3. In **Site configuration → Environment variables**, add `YOUTUBE_API_KEY`
   (a YouTube Data API v3 key). If a key already exists under another name —
   `YOUTUBE_KEY`, `YT_API_KEY`, `YOUTUBE_DATA_API_KEY`, `YOUTUBE_API` or
   `API_KEY` — the function picks it up, so nothing has to be renamed. Without
   a key the subscriber numbers simply stay hidden; everything else keeps
   working.
4. Deploy. `netlify.toml` already sets up the Functions folder, redirects,
   cache headers and a Content Security Policy.
5. Keep **Pretty URLs** on (Site configuration → Build & deploy → Post processing).
   The site's canonical URLs, `sitemap.xml` and structured data use the clean
   URLs: `/`, `/equipment` and `/contactme`. Netlify rewrites the `.html` links in
   the pages to match, and `/contact` and `/contact.html` redirect to `/contactme`.

### Checking the subscriber counts after a deploy

Open <https://farshidsalehivo.netlify.app/.netlify/functions/subscribers>. The
function answers with channel IDs and numbers:

```json
{"counts":{"UCwjhIjcKGbFv_1wh8PyUExQ":1010,"UCsgjaqe0hiWxc_VsA4uqF2Q":88},"updatedAt":"..."}
```

`{"error":"Subscriber counts are not configured"}` means no API key was found —
add the environment variable and redeploy. The page hides the numbers instead
of showing an error, so the site never looks broken.

The contact form posts to Formspree (`mlgvylbv`). To use a different form,
change the `action` on the `<form>` in `contactme.html`.

### Replacing an existing repo

Upload the changed files together, in one commit — the HTML, `style.css`, the
new `fonts/` folder and `netlify.toml` (CSP) belong together, and `index.html`,
`app.js` and `netlify/functions/subscribers.js` talk to each other. GitHub's web
uploader never deletes anything, so also remove the files this version no longer
uses if they are still in the repo: `nubaid.png` (replaced by `nubaid.jpg`), and
older leftovers such as `img1.png` or the previous product image. Deleted files
would otherwise stay online.

### If the domain changes

`farshidsalehivo.netlify.app` appears in the canonical and Open Graph tags on
every page, `sitemap.xml`, `robots.txt` and the JSON-LD block on the homepage.
Search and replace it in those files, and add the new domain under
Netlify → Domain management. `images/og-cover.jpg` also has the URL printed on it.

## Files

| Path | What it is |
|---|---|
| `index.html` | Home: hero, about, skills, reviews, channels |
| `equipment.html` | Camera gear and the affiliate disclaimer |
| `contactme.html` | Contact form plus Fiverr/YouTube links |
| `404.html` | Netlify's not-found page |
| `nubaid.jpg` | Memorial notice image (JPEG fallback for `images/nubaid-900.webp`) |
| `style.css` | The whole design system, one file |
| `app.js` | Menu, footer year, subscriber counts, memorial notice, form submit |
| `netlify/functions/subscribers.js` | Server-side YouTube API call |
| `netlify.toml` | Hosting config (headers, redirects, caching, CSP) |
| `fonts/` | Self-hosted Handjet and Inter (latin `.woff2`) plus their OFL licences |
| `images/` | WebP versions of the photos and the social share card |

## Editing

- **Keep scripts in `app.js` and styles in `style.css`.** `netlify.toml` sets a
  strict Content Security Policy: `script-src 'self'`, `style-src 'self'`, no
  third-party origins. Inline `<script>`, `onclick` attributes, `<style>` blocks
  and external fonts/icons will be blocked. The one exception is the JSON-LD
  block in `index.html`.
- **Cache busting:** `style.css` and `app.js` are linked as
  `style.css?v=20261230b` / `app.js?v=20261230b` in all four pages, and Netlify
  caches them for an hour. When you change either file, bump that date in all
  four pages (`index.html`, `equipment.html`, `contactme.html`, `404.html`) so
  returning visitors get the new version straight away.
- **Fonts:** self-hosted in `fonts/`: `handjet-latin-wght.woff2` (variable
  400–900) and `inter-latin-wght.woff2` (variable 400–600), latin subset only.
  `@font-face` rules sit at the top of `style.css` and every page preloads both
  files. To change a typeface, replace the file (keep the name or update the
  `@font-face` and preload URLs) and the `--font-*` tokens at the top of
  `style.css`. Colours live there too.
- **Icons:** inline SVG — no icon font and no third-party request. Each page
  starts with a hidden `<svg class="icon-sprite">` holding only the `<symbol>`s
  it uses. An icon is written
  `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-name"></use></svg>`
  and takes its colour and size (1em) from the text around it. To add one, paste
  its `<symbol id="i-name" viewBox="…">` into that page's sprite and reference
  it. Paths are from Font Awesome Free 6.5.2 (icons CC BY 4.0 — keep the credit
  comment in the sprite and in this README). The decorative quote on review
  cards is the `.review__mark` icon.
- **Add a product** to the equipment page: copy the `<article class="product-card">`
  block and change the image, text and link. Remove `product-card--feature` when
  there is more than one card so they sit in a grid.
- **Add a review** to the homepage: copy one `<figure class="review">` block
  inside `.reviews`, then change the initial, username, country, star count,
  quote and gig name. Update the "Rated 5 out of 5 stars" text if the rating
  is not five.
- **Memorial notice**: opens on the homepage once a week. The photo lives at
  `images/nubaid-900.webp` with `nubaid.jpg` as the fallback; the close button,
  Escape and a click outside all dismiss it, and the page behind is made
  `inert` while it is open. Someone who has already dismissed it can see it
  again by clearing the `popupLastShown` key in the browser's local storage.
- **Favicon and home-screen files**: the yellow tile with an F. `favicon.ico`
  carries the 16, 32 and 48 px versions and is linked in each page head. The
  `apple-touch-icon.png` (180 px, square) is the one iOS picks, and the
  `android-chrome-*.png` files are listed in `site.webmanifest`, including
  maskable versions full-bleed so Android can crop them.
- **Photos**: keep them around 800 px and export as WebP. The current portrait is
  900 px / 100 KB instead of the original 900 px / 830 KB. `index.html` preloads
  `images/portrait-512.webp` / `portrait-900.webp` for the hero, so keep those
  names (or update the preload) when replacing the portrait.
- **Social share image**: replace `images/og-cover.jpg` (1200 × 630).
- **Contact form**: the optional project-type dropdown adds `project_type` to
  the Formspree email. Keep the `id="formNote"` paragraph and the fields'
  `aria-describedby="formNote"` in sync if you rename either.

## Preview locally

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. The subscriber counts stay hidden here because
Netlify Functions only run on Netlify; use `netlify dev` if you want to test them.

Opening `index.html` straight from the folder also works for looking at the
layout. Asset paths are relative so the photos, fonts, icons and icon sprite
resolve, but the contact form and the subscriber counts need a real server (or
Netlify) to talk to anything.
