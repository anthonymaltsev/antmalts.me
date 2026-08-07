# antmalts.me

Personal site and blog. Hugo (extended), no theme, no JavaScript framework,
no npm. Deployed to Cloudflare Workers with static assets.

The previous site — a SvelteKit build that lived at bugmilkshakes.org — is
archived at [old.antmalts.me](https://old.antmalts.me) (source in the
`bugmilkshakes.org` repo).

---

## Running locally

Requires **Hugo extended ≥ 0.146**. This site is developed against the version
in [`.hugo_version`](.hugo_version).

```sh
brew install hugo     # macOS
hugo server           # http://localhost:1313, live reload
hugo --minify         # production build into public/
```

`hugo server` renders to memory. If you have also run `hugo` at some point,
delete `public/` before deploying so a stale build isn't published.

---

## Adding a post

Every post is a **page bundle** — a directory with an `index.md`, so images and
audio live next to the text that references them.

```
content/blog/my-post/
├── index.md
├── photo.jpg
└── recording.mp3
```

```markdown
---
title: "My Post"
date: 2026-08-06
tags:
  - Travel
  - Photo
cover: "photo.jpg"     # optional; used for the social preview image
---

Body text here.
```

Notes:

- **Tags** are free text. There are no `/tags/` pages by design — tags exist
  only as a client-side filter on `/blog/`. Add a tag to a post and it shows up
  as a filter chip automatically.
- **`cover`** may point into a subdirectory (`"waimea/01-jeep.JPG"`). If it is
  omitted, a `cover.*` at the bundle root is used instead.
- Set `draft: true` to keep a post unpublished; `hugo server -D` shows drafts.

### Shortcodes

```
{{< image src="photo.jpg" caption="A caption" >}}
{{< image src="photo.jpg" caption="Wider" size="large" >}}
{{< audio src="recording.mp3" caption="What this is" >}}
{{< video src="clip.mp4" poster="still.jpg" caption="A clip" >}}
{{< note >}}An editorial aside, e.g. a note added years later.{{< /note >}}
```

For YouTube and Vimeo use Hugo's built-ins — `{{< youtube ID >}}` and
`{{< vimeo ID >}}` — rather than the `video` shortcode, which is for
self-hosted files in the bundle.

Images are resized to webp with explicit `width`/`height` at build time. The
originals are never published (see the `cascade` in `hugo.toml`), so committing
full-resolution photos is fine.

---

## Adding a carousel

Put the photos in a **subdirectory** of the post bundle and point the shortcode
at it:

```
content/blog/japan-trip/
├── index.md
├── day1/
│   ├── 01-arrival.jpg
│   └── 02-station.jpg
└── day2/
    └── 01-temple.jpg
```

```
{{< carousel dir="day1" >}}
{{< carousel dir="day2" >}}
```

- **Slide order is filename order** — prefix numerically (`01-`, `02-`) to
  control it.
- **Captions** come from the page's front matter, keyed by path:

```yaml
resources:
  - src: "day1/01-arrival.jpg"
    params:
      caption: "Landing at Haneda"
```

- The frame takes its **aspect ratio from the first photo** in the directory,
  so a set of same-shape frames fills edge to edge. Odd ones out are fitted
  inside that frame.
- Multiple carousels per page are fine — element IDs come from `.Ordinal`.
  **Do not nest a carousel inside another shortcode**: `.Ordinal` is scoped per
  parent, so nested calls can produce duplicate IDs.
- Works without JavaScript (CSS scroll-snap handles scroll and swipe). The JS
  adds click zones, arrow-key control and the counter, and only loads on pages
  that actually contain a carousel.

---

## Deploying

Pushing to `main` deploys, via **Workers Builds** connected to this repo.

| Setting | Value |
| --- | --- |
| Build command | `hugo --minify` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build variable | `HUGO_VERSION` = version in `.hugo_version` |

`wrangler.jsonc` sets `assets.directory` to `public` and
`not_found_handling` to `404-page`. There is no Worker script — files are
served straight from Cloudflare's edge.

### About the Hugo version

Cloudflare's build image ships its own Hugo (0.147.7 at time of writing) and
`HUGO_VERSION` overrides it. Setting it keeps CI matched to local.

The templates deliberately avoid APIs newer than 0.146, so the site still
builds on Cloudflare's default Hugo if that variable is missing or its value
format is wrong. Verified against both 0.147.7 and the pinned version. Keep it
that way: if you use a newer Hugo API, either confirm it builds on the image
default or treat `HUGO_VERSION` as mandatory.

`.hugo_version` is *not* read automatically by Cloudflare — it records the
intended version for humans and for `HUGO_VERSION`.

### First-time setup

1. Workers & Pages → Create → import this repo, with the settings above.
2. Worker → Settings → Domains & Routes → Add → **Custom Domain** →
   `antmalts.me` (and `www.antmalts.me` if wanted). Use *Custom Domain*, not
   *Route* — it creates the DNS record for you.

---

## Layout notes

Hugo overhauled templates in 0.146; this repo uses the current layout, so most
tutorials online will not match.

```
layouts/
├── baseof.html      home.html      page.html      section.html    404.html
├── _partials/       head, header, footer, post-card, figure, social-links, …
└── _shortcodes/     carousel, image, audio, video, note
assets/
├── css/             main.css, carousel.css, chroma.css
└── js/              carousel.js, tag-filter.js
```

There is no `layouts/_default/` — it no longer exists in Hugo.

**Zero JavaScript is the default.** A text post ships none. The carousel and
tag-filter scripts are loaded conditionally via `.HasShortcode` and page type.
Keep it that way.

**Syntax highlighting** is build-time via Chroma, class-based, with light and
dark palettes in `assets/css/chroma.css`. Regenerate with:

```sh
hugo gen chromastyles --style=github       # light
hugo gen chromastyles --style=github-dark  # dark (wrapped in a media query)
```
