# Ciconia Apartments website

Marketing/booking site for Ciconia Apartments, a small guesthouse (3 apartments) in
Stojakovo, North Macedonia, owned by Filip. Static HTML/CSS/vanilla JS, no build step,
no framework, no package.json. Hosted on GitHub Pages at this repo
(`filipkjamilov/ciconiaweb.github.io`) with a custom domain via `CNAME`
(`www.ciconiaapartments.com`). Pushing to `main` deploys directly — there is no staging
step, so treat commits to `main` as live.

## Running locally

No build/install needed. From the repo root:

```
python3 -m http.server 8765
```

Then open `http://localhost:8765`. No bundler, no npm.

## Pages

- `index.html` — home (hero, highlights, gallery preview, booking widget, footer)
- `aboutUs.html` — story/history page
- `galery.html` — full photo gallery, split into sections per apartment + grounds + village
- `assets/css/main.css` — the entire site's styles (single hand-written stylesheet, not
  compiled from anything — see "Legacy cruft" below)
- `assets/js/site.js` — all site behavior (nav, guest picker, booking redirect, gallery
  loader/lightbox, footer map), plain IIFE, no modules/bundler

The site was fully redesigned from an old HTML5UP "Phantom" template (dark academic
serif+sans design system, stork/nature theme: deep green `--color-primary`, brand
orange `--color-accent: #cd5b31` matched exactly to the real logo's beak color).

## Image / gallery system — READ THIS BEFORE TOUCHING PHOTOS

All photos live under `images/galery/<folder>/pic1.jpg, pic2.jpg, ...` — sequential,
no gaps, one folder per section:

- `superior-apartment/`, `one-bedroom-no-2/`, `one-bedroom-no-3/` — the three bookable units
- `general/` — garden, entry, common areas
- `village/` — the village + storks
- `about-us/` — **dedicated, isolated** set (currently pic1/pic2/pic3) used only by
  `aboutUs.html`. It exists specifically so the owner can reorganize/rename apartment
  photos without breaking the About page again (see incident below).

**`galery.html` auto-detects photo count per folder** — `assets/js/site.js`
(`findFolderPhotos`) checks `pic1.jpg, pic2.jpg, ...` with HEAD requests in batches of 4
and stops at the first batch where all 4 are missing (so photos after a larger gap won't
show); the photos themselves lazy-load. A few 404s per folder in the console are expected. Adding/removing photos in these folders (keeping sequential
`picN.jpg` naming) needs zero code changes for the gallery page.

**`index.html` and `aboutUs.html` do NOT auto-detect** — they hardcode specific
`images/galery/<folder>/picN.jpg` paths for the homepage preview grid and the About Us
story images. This is a known fragility: the owner has already broken these twice by
renaming/culling photos in `one-bedroom-no-3/` (it went from 43 → 15 images, shifting
which numbers exist). If this keeps happening, the fix is to make the homepage preview
and About Us pull from small dedicated folders (like `about-us/` already does) or make
them probe-and-pick like the gallery page does. Whenever you touch gallery folders,
grep for stale references first:

```
grep -oE 'images/galery/[^"]+\.jpg' index.html aboutUs.html | sort -u
# then curl -o /dev/null -w "%{http_code}\n" each path against a local server
```

**HEIC conversion**: the owner supplies photos as iPhone `.HEIC` files. macOS `sips`
alone does NOT reliably bake in EXIF rotation when converting HEIC→JPEG (it copies the
orientation tag but leaves pixels unrotated, so images can come out sideways in
contexts that ignore EXIF, e.g. CSS backgrounds). The correct pipeline is: `sips` to
decode HEIC → Pillow's `ImageOps.exif_transpose()` to bake in correct rotation and
strip the tag → resize (cap ~2000px long edge) → save JPEG q≈78. Don't just `sips -Z`
a HEIC and call it done.

## Third-party booking integration

`assets/js/site.js` top-of-file constants:

- `AIRBNB_LISTING_URL` — real Airbnb room URL
- `BOOKING_COM_URL` — real Booking.com property URL (clean URL only — deliberately
  stripped of the session/affiliate query params from the original share link, since
  those are tied to one search session / affiliate ID and shouldn't be hardcoded)
- `MAP_EMBED_URL` / `MAP_DESTINATION` — Google Maps embed (uses the real Place ID via
  the embed's `pb=` param) and a text-based destination for the "Get Directions" link
  (deliberately NOT using raw lat/lng — the embed's center coordinates aren't exactly
  the pin, so directions use the verified listing name instead)

The homepage booking widget (`#booking-form`) lets guests pick check-in/check-out +
guests (adults/children/infants — no pets, the property doesn't allow them), then
reveals two buttons (`#airbnb-link` styled as primary/pink, `#booking-link` as
secondary) built with the right query params for each platform. Booking.com has no
"infants" concept, so infants get folded into its `group_children` count.

## Known gotchas already fixed (don't reintroduce)

- **Mobile nav drawer height**: use explicit `top/right/bottom/left`, NOT the `inset`
  shorthand — `inset` support gaps on some mobile browsers caused the drawer background
  to only cover its content height instead of the full screen.
- **`hidden` attribute vs explicit `display`**: an element with a class that sets
  `display: flex/inline-flex` etc. will NOT be hidden by the `hidden` attribute alone
  (author CSS beats the UA stylesheet at equal specificity). Add an explicit
  `selector[hidden] { display: none; }` override wherever JS toggles `hidden` on such
  elements (see `#search-btn[hidden], #results-row[hidden]` in main.css).
  Buttons with `white-space: nowrap` inside a flex row can overflow mobile viewports —
  stack them (`flex-direction: column`) below ~700px instead of shrinking them.
- **Mobile toggle button z-index**: the hamburger/X button must have its own
  `position: relative; z-index` higher than the nav drawer, or the drawer (being
  `position: fixed`) paints over the static toggle button and hides it once open.

## Legacy cruft (not cleaned up, low priority)

`assets/sass/` and the original `.scss` sources are leftover from the pre-redesign
HTML5UP template — there is no build step that consumes them anymore (`main.css` is
hand-written directly). Safe to delete if anyone wants to tidy up, but harmless as-is.
`assets/webfonts/` IS actually used (referenced by `fontawesome-all.min.css`) — don't
remove that.

## Brand assets

- `images/stork-mark.svg` — the real stork icon only (owner-exported from the master
  Inkscape file, cropped tight), used as the small nav-bar brand mark. Forced white via
  CSS `filter: brightness(0) invert(1)` while floating over the dark hero, reverts to
  true color once the header goes solid on scroll.
- `images/logo-full.svg` — the complete real lockup (stork + "CICONIA apartments"
  wordmark), used in a white card in the footer. Do not regenerate/invent either of
  these — they came from the owner's real brand files on their external drive.
- `images/2devs-logo.svg` — logo of 2devs, who made the site, used in the footer credit on
  all three pages. Copied from `packages/brand/logo/logo-on-dark.svg` in the 2devs repo.
  Links to https://www.2devs.mk (due online early January 2027).

## Open items / things the owner may ask about next

- Homepage/About Us hardcoded image refs are fragile to folder reorganization (see
  above) — offered to make them auto-detect like `galery.html`, not yet done.
- `general/` and `village/` galleries are still growing as the owner adds more photos.
- Favicon (`images/favicon.png`) was never verified as a real brand asset vs. a leftover
  placeholder from the original template — flagged to the owner, not yet addressed.
