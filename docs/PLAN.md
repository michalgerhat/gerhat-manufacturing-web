# Plan & progress

## Progress
A ticked phase means its PR has passed the owner's review and Copilot's, and is waiting for (or has had) the owner's merge.

- [x] 00 Bootstrap: repo, README, .gitignore, this plan
- [x] 01 Monorepo scaffold: PR #1
- [x] 02 Strapi app + content model: PR #2
- [x] 03 Web foundation (routing, i18n, layout): PR #3
- [x] 04 Category page: PR #4
- [x] 05 Standard design page: PR #5
- [x] 06 Halo design page + blocks: PR #7
- [x] 07 Home, About, 404, privacy: PR #8
- [x] 08 Search: PR #10
- [x] 09 SEO layer: PR #11
- [x] 10 Production infra + deploy: PR #13
- [x] 11 Analytics: PR #16
- [ ] 12 QA + launch
- [x] 13 CMS editing: shared slug/relations, locale copies, design video, hero media position, media hints
- [x] 14 Vertical videos: orientation toggle for YouTube/Vimeo, portrait uploads at the narrow width
- [x] 15 AI disclosure: footer-linked page next to Privacy (what's built with AI, what's made by hand)
- [x] 17 Rich design lane: title, text and background image/video beside a lane; fades as the lane scrolls
- [x] 18 Gallery thumbnails: a long row scrolls like a design lane (small buttons, fades, no scrollbar) and no longer widens the page on mobile
- [x] 19 Search-result favicon: icons served from fixed root URLs (`/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`) instead of an inlined data URI
- [x] 20 Image alt fallback: gallery, gallery-block and media + text images without CMS alternative text get "Title – image N of M" (counting images only; the title alone for one image)
- [x] 21 Media caching + image delivery: media cached for a year (immutable), URLs versioned with the file's last change so a replaced file still updates; gallery `sizes` follow each image's aspect ratio, so portrait photos no longer download at twice their shown width
- [x] 22 Contact address: Global's contact is localized (each language has its own e-mail and address); the footer shows the address under Contact, line by line as entered; a Global switch hides the footer's category list
- [x] 23 Footer without categories: brand and tagline span two columns (tagline up to 576 px), Contact and Follow in columns 3 and 4
- [x] 24 Multi-line specs: a spec value can have several lines (extra print parameters, hardware needed), shown line by line as entered
- [x] 25 Halo page options: the standard content (gallery, text, store buttons; anchor `#details`) above the blocks, below them or hidden; a "Coming soon" store platform (a disabled button without a store); an Image block (page column or full screen width); every block heading optional except Large heading's; an anchor per block; hero text left or centred; images in the page column fit the screen's height, and those beside text open in the lightbox; Rich text centred; an accent colour per halo design (Strapi's colour picker; buttons, links, icons and step numbers; fills keep the exact colour with white or black text by contrast, links are darkened where needed to keep 4.5:1 on white); related designs picked by hand on any design, replacing the automatic ones, or turned off per design; galleries saved with the old `grid` layout migrated to `row` on startup; the gallery's row layout (was grid) shows each image at its own aspect ratio in one full-width row that scrolls, centred when it doesn't fill the window; feature icons are uploaded images (SVG allowed, checked for scripts and external references on upload), tinted with the accent per feature on a light tile; images grow into the lightbox and back (View Transitions); anchor links scroll smoothly (both without animation under reduced motion)
- [x] 26 Design tabs: a Tab block in a halo design's body starts a tab (label, optional anchor, else one made from the label); the blocks above the first Tab always show, each Tab holds the blocks up to the next one, and the standard content stays outside the tabs. A row of tabs from 768 px up, an accordion below it (one section open at a time, and it can be closed); `?tab=` opens a tab (rendered by the server, shareable, the canonical URL leaves it out); links to a tab or to a block inside a closed one open it and scroll there smoothly (instantly with reduced motion); closed panels are in the HTML and found by the browser's find in page where it supports `hidden="until-found"`. The row of tabs, or an open section's heading on a phone, sticks under the header (a row that wraps onto more lines doesn't); a tab opens with a short fade, and the clicked tab stays put on the screen while the content changes. Empty tabs are left out, and a single tab shows without tabs
- [x] 27 Block carousels: the media of Media + text and of each step of a Steps block takes several images or videos; with several files they show as a carousel with thumbnails like a design's gallery (its own lightbox), with one as before. A Steps block with a carousel spans the page column (text and media 1:2), with a line between steps
- [x] 28 Step anchors: each step of a Steps block can have an anchor of its own, so a `#…` link leads to that step (and opens the tab it is in). Step anchors share the page's names with block anchors: the first in page order keeps a name, and the page's own (`details`…) are refused
- [x] 29 Links to other sites + wider step text: a rich-text link to another hostname opens in a new tab, with an icon after it and "opens in a new tab" for screen readers; a Steps block with a carousel splits text and media 1:1 instead of 1:2, so long steps don't run far below their images
- [x] 30 Separator below tabs: on a halo design with tabs and the standard content at the bottom, a line between the tabs and the standard content
- [x] 31 Scrolling tabs: a row of tabs too long for the screen stays one line and scrolls sideways (no scrollbar), a white fade marking each edge with more to scroll to; the selected tab, or one reached with the keyboard, scrolls fully into view. Replaces the row that wrapped onto more lines, whose tabs could stick on top of each other
- [x] 32 Tab control: the row of tabs is an ARIA tab list (tabs with `aria-selected`, tab panels named by their tabs). It is one keyboard stop, the selected tab; the left and right arrows (round at the ends), Home and End move between tabs and open the one reached, and Tab goes on to the open panel. The accordion keeps its disclosure buttons, its panels now regions named by them
- [x] 33 Hero and rich lane centring: a hero without media lets its heading run across the page column (its text keeps a readable width); a rich lane with too few designs to fill it centres them under its text, and a lone design on a phone stands in the middle of the two columns

### Deviations from the plan
- **00:** the repo only allows squash merges, and merged branches are deleted automatically. Change this in repo settings if you prefer merge commits.
- **01:** TypeScript 6.0 instead of 7.x. The official TanStack Start scaffold still targets 6, and 7 (native compiler) can be adopted later in its own PR.
- **01:** no local pre-commit secret hook (it would need the gitleaks binary on every machine). GitHub secret scanning + push protection and a gitleaks job in CI cover it.
- **01:** Vitest has its own `vitest.config.ts`, so the app's server plugins (TanStack Start, Nitro) don't load in tests.
- **02:** Strapi syncs non-localized scalars and components across locales, but **not relations**. Added `apps/cms/src/locale-sync.ts`, which copies shared relations (design categories/primary category/tags, category parent, home featured items) to the other locales' drafts. The web app reads relations from the **default locale (en)**, and only text from the requested locale.
- **02:** dev ports are Postgres **5433** and Strapi **1338**, because 5432 and 1337 are taken by other software on the dev machine. Production ports are unaffected.
- **02:** media upload goes to local disk for now. The Cloudflare R2 provider is set up with production infra in increment 10.
- **02:** `packages/cms-types` uses a small generator that reads the schema JSON, instead of Strapi's own generated types, so the web app doesn't depend on `@strapi/strapi`.
- **02:** store links are **shared** across locales (one URL per platform). Make them localized if the Czech and English stores ever differ. *(14: still shared; the label is gone, the site names the platform, and a link has an optional price.)*
- **03:** the language switch is a plain link to each other locale (with `hreflang`), not a Radix DropdownMenu. With two locales a menu only adds a click, and links work without JS.
- **03:** UI messages are called with an explicit locale (`m.key(inputs, { locale })`) taken from the route, instead of Paraglide's URL/cookie strategies and server middleware. This keeps the locale out of global state during concurrent SSR requests. The generated `src/paraglide` is git-ignored and compiled by the Vite plugin, or by `pnpm --filter @gerhat/web i18n` before typecheck.
- **03:** e2e tests run the production build against a small mock Strapi (`apps/web/e2e/strapi-mock.ts`) that answers with the same MSW handlers the unit tests use.
- **03:** the header menu leaves out categories that have no published translation in the page's locale (and their children), so it never links to a page that would 404.
- **03:** no favicon yet: the page declares an empty icon (`data:,`) until the owner supplies brand assets.
- **04:** the listing doesn't ask Strapi to filter by category. The server caches a small index of every published design (slug, `sortIndex`, categories and cover from the default locale; title and excerpt per locale) and filters, sorts and paginates in memory. This keeps relations on the default locale, avoids long `$in` filters, and the same index can feed search in 08. Fine up to a few thousand items. The header menu now shares the cached category structure.
- **04:** a `page` past the end redirects to the last page instead of a 404, because switching language can land on a locale with fewer translated items.
- **04:** sorting and pagination are full page loads (links and a GET form) rather than client-side navigation, so they work the same with and without JavaScript.
- **04:** the category description (Markdown) and cover are not shown yet. The Markdown renderer arrives with the design page in 05, which also adds the `/design/{slug}` route that the cards already link to.
- **04:** design changes from the owner: the accent is Tailwind blue-800 instead of orange, and item cards are borderless with a square-cornered cover and centred text below.
- **04:** fixed a header bug from 03: clicking a link in a desktop dropdown did nothing. Every dropdown stays mounted for crawlers, so a click inside the open one counted as "outside" for each closed one, which closed the menu before the click landed. Clicks inside the navigation no longer dismiss it.
- **04:** process change from the owner: the owner reviews each PR before Copilot is requested (implement → self-review → owner → Copilot). Headed e2e runs locally use one worker, so only one browser window is open at a time.
- **05:** the lightbox is a native modal `<dialog>` instead of a Radix Dialog, following Modern Web Guidance: it gets focus handling, Escape and an inert page from the browser. The gallery is a CSS scroll-snap carousel, so swiping is native and it still scrolls without JavaScript. Previous/next arrows only show with a mouse, and fade out while the pointer rests; touch screens swipe. While the lightbox is open the page behind doesn't scroll and its scrollbar is hidden.
- **05:** Markdown is rendered by `react-markdown` + `remark-gfm` into React elements, never an HTML string. Raw HTML in the CMS text is dropped and unsafe link protocols removed. Its headings start one level below the section heading, so the page keeps one `h1`.
- **05:** the design page reads the design by `documentId` (found through the cached design index), with media and relations from the default locale and text from the page's locale. The cover is the first gallery image. Related designs are up to 4 from the same primary category first, then any shared category. Store links that aren't http(s) are dropped.
- **05:** halo designs use the standard template until 06 adds the block renderer. The category description (Markdown, page 1 only) now shows under the category heading; the category cover still isn't shown.
- **05:** the desktop header no longer uses Radix NavigationMenu. Its always-mounted dropdowns cancelled every Escape keypress on the page, so no native `<dialog>` could close on Escape. Each category with sub-categories is now one link to its page, with a chevron inside it. Its native popover dropdown opens on hover, or when the link gets keyboard focus, and starts with "All in {category}". The popover handles Escape and click-outside. The top-level category stays highlighted on every page below it: deeper categories and design pages too, taken from the page's breadcrumb trail. (Change from the owner's review.)
- **05:** Inter is preloaded (Czech pages also load latin-ext), and until it arrives the text uses "Inter Fallback": Arial resized to Inter's width and line metrics, measured in Chromium. The swap no longer makes the text jump. This replaces the 03 `font-size-adjust`, which matched letter height but not width.
- **05:** process change from the owner: e2e runs headless and in parallel locally too, the same as CI.
- **06:** blocks are mapped on the server into a typed view-model (`apps/web/src/lib/blocks.ts`), so components get trimmed text, checked URLs and resolved media. A block of an unknown type, or one missing what it needs (a gallery with no files, a video without a file or a YouTube/Vimeo URL, a hero without a heading…), is left out and logged with a warning; the rest of the page renders. The same mapper and `populate` will serve the Home and About blocks in 07.
- **06:** the design `body` is localized as a whole in Strapi (blocks and their media), so it is read from the page's locale, not the default one. It holds no relations, so the CLAUDE.md rule about relations is unaffected.
- **06:** a halo page keeps the standard page's top (gallery, title, store links, specs, tags) and shows its blocks where a standard page has the Markdown description; related designs follow. A halo design with no block that can render shows its description instead. Block headings are `h2`; Markdown inside a block starts one level lower. (Change from the owner's review: the first version opened with a Hero block as the page title.)
- **06:** YouTube/Vimeo videos sit behind a façade: the CMS poster and an icon-only play button (named for screen readers), which is a real link to the video's page (works without JS). Clicking it loads the player in place from `youtube-nocookie.com` or Vimeo with `dnt=1`, so nothing contacts YouTube or Vimeo before the visitor asks. No third-party thumbnails are fetched; without a poster the façade is a dark box. A short note under the video says where it plays from.
- **06:** a Store CTA block without links of its own shows the design's store links (as the CMS field's help text says); with none at all it is left out. A Hero button may link to an http(s) URL or a path on this site. Vimeo links keep an unlisted video's privacy hash; showcase and album links aren't single videos and are skipped.
- **06:** the lightbox is now its own component (`components/design/lightbox.tsx`), shared by the design gallery and the blocks. A gallery block's grid shows uniform 4:3 tiles with each file whole (never cropped); an image tile opens the lightbox there and browses the whole gallery. The carousel layout reuses the design page's carousel. A media + text image opens alone in the lightbox. Gallery files appear once each, like the design gallery. Uploaded videos use `preload="metadata"`; `loading="lazy"` on video is skipped until it is Baseline.
- **06:** the Quote block is replaced by a generic **Large heading** block (`blocks.large-heading`: `above`, `heading`, `below`; no media). For a quote the owner puts “ above, the quote as the heading and the author below; a line above made only of punctuation shows as a large accent mark. **Schema change: existing Quote blocks are dropped on deploy** (only seed data existed). Feature grids centre an incomplete last row. (Changes from the owner's review.)
- **06:** ten hand-drawn feature icons (material, clock, layers, support, ruler, weight, printer, tool, check, star) match the CMS's icon list.
- **07:** the home page opens with the Home hero (its heading is the page's `h1`), then the Home blocks, then featured categories (cards styled like design cards, with the category cover; the default locale's relation, in the CMS's order, untranslated ones left out). Without a published Home (or hero) the page shows the site name and tagline.
- **07:** featured designs are a repeatable **Design lane** block (`blocks.design-lane`: heading + hand-picked designs) in Home's blocks, so the owner can add several lanes with their own titles. Being a block, a lane is localized with the rest of the blocks: each locale picks its own designs (Strapi's "fill in from another locale" copies them), an exception to reading relations from the default locale. Designs without a translation in the locale are left out; a lane with none is skipped. From `sm` up a lane is one row that scrolls sideways out to the screen's edges, its first card lined up with the page column (`<main>` is a size container, so the lane measures the page in `cqw`). It snaps, the next card peeks in, white fades mark the edges with more to scroll to, and there's no scrollbar; previous/next buttons for the mouse work like the gallery carousel. On phones it is a column of the first four. **Schema changes: `Design.featured` and `Home.featuredDesigns` are removed** (unused / replaced; only seed data existed). (Changes from the owner's review.)
- **07:** About is `/{locale}/about`, built entirely from its blocks: the CMS title isn't shown, it only names the document. A leading Hero block is the page's `h1` (like Home); otherwise the title is a visually hidden `h1`. (Change from the owner's review.) Without a translation it is a 404, the language switcher sends that locale to its home, and the footer leaves the link out. The site is one person's, so the link reads "About me" / "O mně". It sits in the header (beside the language switch on desktop, below the categories in the drawer) and in the footer's bottom bar next to Privacy. Between `lg` and `xl` the header's gaps and item padding are a little tighter, so the extra link doesn't wrap the category bar. (Change from the owner's review.)
- **07:** the privacy note (`/{locale}/privacy`) is UI text in `messages/*.json`, not CMS content, because it describes what the code does (the `lang` cookie, the video façade) and must change with it. Umami gets its line in 11.
- **07:** the 404 page inside a locale also lists the top-level menu categories.
- **07:** a path without a locale prefix (`/about`, `/design/x?y=1`) 302-redirects to the same path and query in the visitor's locale, picked like `/` (`lang` cookie, then `Accept-Language`, then en; `no-store`, `Vary: Accept-Language, Cookie`). A first segment that looks like a language code (`/de/…`) is still a 404. (Change from the owner's review.)
- **08:** the header has a search **icon at every width**, not a field on desktop. A field pushed the category bar onto a second row at every desktop width. The icon opens a native modal `<dialog>` (not a Radix Dialog). At every width it takes the header's place as a bar of the same height, with the suggestions below the field, and the page isn't dimmed. On wide screens the field and close button are centred, at most 48rem wide. Click outside closes it (`closedby="any"`, with a small fallback for Safari). (Change from the owner's review.)
- **08:** before JavaScript runs, the header's search icon is a link to `/{locale}/search`, whose own form works without JavaScript. With JavaScript an empty (or blank) field doesn't submit.
- **08:** one line style across the UI. The search field and the sort button have no box, only a bottom line (`field-underline`). Focus, or an open sort list, turns it into a 2px accent line. The current category in the header gets the same 2px accent line along the bottom of its box (`nav-underline`), replacing the text underline. Hovering a header item (or opening its dropdown) shows a lighter version of that line instead of a grey background; icon-only buttons (search, close) turn their icon accent instead; the mobile drawer's rows keep their background. Footer links turn accent on hover. Category chips and outlined buttons draw their focus ring over their own border (`focus-field`), so the focused box is as big as the unfocused one. (Changes from the owner's review.)
- **08:** the sort control is no longer a `<select>` in a GET form. It is a button showing the current order that opens a native popover list styled like the header's category dropdowns. Each order is a link, with a tick on the current one. While the list is open the button turns accent and the chevron turns over. The button opens the list declaratively (`popovertarget`), so it works without JavaScript. The popover helpers moved from `desktop-nav.tsx` to `lib/popover.ts`. Browsers without the Popover API (it is Baseline since January 2025) keep every `.nav-dropdown` hidden, so no list is stuck open; there the header's category links still work and listings stay in default order. (Change from the owner's review.)
- **08:** suggestions start at **3 characters** (a full search still runs from 2). The results page's field suggests too, in a list that floats over the results. Its prefilled query isn't suggested again until the visitor edits it. (Change from the owner's review.)
- **08:** the suggestion list is an ARIA 1.2 combobox. It shows up to 6 designs (thumbnail and title) and a last option "Show all results (N)". Arrow keys move through the options and wrap back to the field. Enter opens the highlighted option, or the results page if none is highlighted. Escape first closes the list, then clears the field, then closes the panel. A status region announces the count.
- **08:** the index covers title, excerpt, the names of the design's categories **and their ancestors** (so "organizers" finds items in its sub-categories), tag names and the description as plain text. Halo blocks are not indexed. Every word must match (AND). Prefix matching is on; typo tolerance applies only to words over 4 characters. Title matches are boosted ×4, tags and categories ×2, the excerpt ×1.5. Relations come from the default locale and names from the page's locale, like the category pages.
- **08:** the index is rebuilt every minute from the cached catalog data, not every 10 minutes, so a newly published design is searchable within about two minutes. The rebuild on the publish webhook still arrives with 10. Results are in relevance order and have no sort control. They paginate 24 per page, and a page past the end redirects to the last page. With no results, the page offers the top-level categories.
- **08:** the header shows the owner's **logotype** (`src/assets/brand/gm-logotype.svg`, the logo with its own lettering; the site name is its alt text), 44px tall on phones and 48px from `sm`, moved down 5.6% of its height so its lettering (not the whole image) is centred on the header row. The footer keeps the site name as text. Both brand files are kept as supplied apart from Git's line-ending normalization and excluded from Biome; `gm-logo.svg` (the logo alone) is unused for now. The favicon is `favicon.svg`: the owner's thick-line logo for small sizes (`gm-logo-thick.svg`, its path copied unchanged; at 85% size, nudged slightly right and down) on a white square with rounded corners (radius 17.5% of the side), so it also shows on dark browser tabs. It replaces the empty `data:,` icon from 03. A logo uploaded to the CMS Global still replaces the logotype in the header. On phones the header gap is tighter and below 400px the Menu button shows only its icon (the label stays for screen readers), so nothing overflows down to 320px. (Owner's choice after trying the logo + text version too.)
- **09:** every page's head comes from one builder (`apps/web/src/lib/seo.ts`, `pageHead`): title, meta description, canonical, `hreflang` for each language the page is published in plus `x-default` (the English version, when there is one), Open Graph and Twitter card tags, and JSON-LD. Absolute URLs use `SITE_URL` (set in production with 10); without it, the request's origin.
- **09:** descriptions fall back from the page's CMS SEO description to its own text (a design's excerpt, else its description as plain text; a category's description as plain text), then to Global's default SEO description, then the tagline. The link-preview image falls back from the page's SEO image to its cover (designs: then the first gallery image; home: the hero image), then Global's default SEO image. Previews use Strapi's `large` format (1000px) and skip SVGs. Global's default SEO title and noindex are not used.
- **09:** a design is a schema.org **`CreativeWork`**, not a `Product`: Google requires a price, reviews or a rating for product results, and the site has none. Its store links are `Offer`s with only a URL. Category pages have `BreadcrumbList` + `ItemList` (positions continue across pages), design pages `BreadcrumbList` + `CreativeWork`, home `WebSite` + `Organization` (logo: the CMS logo, else the bundled logotype), About `Organization`.
- **09:** a category's later pages (`?page=2`…) keep `page` in their canonical but have no `hreflang` alternates, because the other language may have fewer pages. A page marked **noindex** in the CMS gets `robots: noindex`, no canonical or alternates, and is left out of the sitemap; search results stay `noindex` too. `robots.txt` allows everything except `/_serverFn/`; search isn't disallowed, so crawlers can see its `noindex`.
- **09:** `/sitemap.xml` lists home, About, privacy, categories and designs in each locale they are published in, with `xhtml:link` alternates and `lastmod` from that locale's `updatedAt` (privacy has none). If the CMS fails it answers 503 with `Retry-After` instead of a partial sitemap.
- **09:** cache headers: successful HTML pages get `public, max-age=0, s-maxage=300, stale-while-revalidate=86400` from a request middleware (`apps/web/src/start.ts`); redirects, 404s and errors get none, and the per-visitor locale redirects keep `no-store`. The sitemap is cached like pages, `robots.txt` for a day. Server-function responses (data for client-side navigation) aren't cached yet; 10 decides that together with the publish-webhook purge.
- **09:** Lighthouse (mobile preset, production build against the mock CMS) scores 100 for performance, accessibility, best practices and SEO on home, a category, a standard and a halo design, and About, in both languages; LCP 1.1–1.4 s, CLS 0. Its non-scored hints (unused JavaScript, uncompressed HTML, render-blocking CSS) are for 10, where Caddy/Cloudflare compress responses, and 12. Google's Rich Results Test needs a public URL, so it moves to after the deploy in 10. The head, structured data, sitemap and headers are covered by unit tests and `e2e/seo.spec.ts`.
- **10:** content changes reach the site from **code in the CMS** (`apps/cms/src/revalidate.ts`), not a webhook set up in the admin: on publish, unpublish, delete and media edits it calls the website's `POST /api/revalidate` over the internal Docker network with a shared secret (`REVALIDATE_SECRET`). Caddy answers that path with 404 from outside. Saving a draft doesn't call it. The website drops all its in-memory caches at once (search rebuilds on the next search) and purges **everything** on Cloudflare 2 s after the last call, so publishing both languages is one purge. A change shows on many pages (categories, home lanes, search, sitemap), so purging by URL wasn't worth the bookkeeping. The one-minute cache expiry stays as the fallback.
- **10:** Cloudflare caches only what the site marks cacheable: a Cache Rule makes HTML eligible with *"use cache-control header if present, bypass cache if not"*. So 404s, per-visitor redirects and server-function responses (data for client-side navigation, the open question from 09) are never cached at the edge; the server's own one-minute cache covers them.
- **10:** TLS: Cloudflare *Full (strict)* with a Cloudflare Origin certificate in Caddy (no Let's Encrypt). Caddy compresses with zstd/gzip (the 09 Lighthouse hint), redirects `www` to the bare domain and proxies `cms.` and `stats.`. Only Caddy publishes ports; Postgres is on an internal network.
- **10:** media goes to **R2** (served from `media.gerhat.cz`; the owner's choice over the VPS disk, so the VPS keeps no media and backups stay small). Without `R2_BUCKET` it falls back to a Docker volume. The website reaches Strapi internally (`http://cms:1337`), so relative media URLs use the new `STRAPI_PUBLIC_URL`. **The upload limit drops from 250 MB to 95 MiB** (≈ 99.6 MB), because Cloudflare's free plan refuses request bodies over 100 MB (owner's choice over taking `cms.gerhat.cz` off the proxy).
- **10:** the Umami container and its database are part of the stack now (`stats.gerhat.cz`); the site starts sending to it in 11.
- **10:** deploys: one reusable workflow called by `deploy-web.yml` and `deploy-cms.yml` (path filters, plus a manual *Run workflow*). It builds the image, pushes it to GHCR (commit SHA + `latest`), copies `infra/` to `/opt/gerhat` and runs `infra/deploy.sh`, which waits for the Docker health check (web: new `/healthz`; Strapi: `/_health`) and **rolls back** to the previous image if it fails. Deploys don't wait for CI on `main`: branch protection already requires CI on the PR, and CI now also builds both images. The VPS logs in to GHCR with the job's own token per pull, so the packages can stay private. Every deploy waits for the owner's approval (the `production` environment's required reviewer; owner's choice).
- **10:** backups: nightly `pg_dump` of both databases (and the uploads volume while R2 isn't used), 14 days on the VPS and a copy in a private R2 bucket via rclone. The VPS `.env` is not backed up; the runbook says to keep it in a password manager.
- **10:** verified on a local copy of the stack (same compose file, Caddyfile and images, a self-signed certificate in place of the origin one): routing for all four hostnames, `Secure` admin cookies behind the proxy, publish → page updated within 1 s, a draft save not shown, compression, backup + restore, and `deploy.sh` both deploying and rolling back a broken image.
- **10:** **live on 2 Dec 2026** at https://gerhat.cz, set up with the owner following `infra/README.md`. The VPS is at Forpsi; DNS moved from Forpsi's nameservers to Cloudflare (a new NSSET at Forpsi). Both deploy workflows ran from `main` after the owner's approval. On the first CMS deploy Caddy started without the website and simply answered 502 until the web deploy, instead of failing the deploy. Checked in production:
  - `/` → `/en`, `www` → bare domain, `http` → `https`, the canonical URL from `SITE_URL`.
  - Cloudflare caching pages (`cf-cache-status: HIT`), `/api/revalidate` blocked from outside.
  - A category published in the admin was in the live menu at once, with one Cloudflare purge logged.
  - A manual run of the nightly backup.
- **10:** the owner chose to make the site public right away, instead of hiding it behind Cloudflare Access until launch.
- **10:** secrets are generated with `openssl rand -hex 32`, not base64 (PR #14): base64 can contain `/`, `+` or `=`, which break the Umami database URL.
- **10:** DNSSEC: enabled in Cloudflare on 2 Dec 2026, which signs the zone and publishes CDS/CDNSKEY. Nothing was set at Forpsi: the .cz registry's automatic KEYSET management should add the DS record after it has seen those records unchanged for about a week. Until then resolvers treat the domain as unsigned, as before. If no DS record shows up within about two weeks, the fallback is a KEYSET at Forpsi with Cloudflare's DNSKEY (flags 257, algorithm 13). Never turn it off in Cloudflare while a DS record exists at .cz.
- **10:** still to check in production: the first media upload landing in R2 and showing from `media.gerhat.cz`, the backup's copy in the R2 bucket, and Google's Rich Results Test. All three need real content; they move to 12.
- **11:** Umami's tracker and endpoint are served first-party at `/_s/script.js` and `/_s/api/send` by **Caddy**, not a web server route: Caddy passes them straight to Umami with the visitor's headers (Cloudflare's `cf-connecting-ip` for the country), and nothing else of Umami is reachable on the main domain. The bare `respond /api/revalidate* 404` from 10 moved into its own `handle` block, because next to `handle` blocks Caddy would run it last.
- **11:** the site's Umami ID is `UMAMI_WEBSITE_ID` on the VPS (runbook step 5.4); without it pages load no tracker (local, tests). Only `SITE_URL`'s hostname sends (`data-domains`). The root document renders the two tags itself: a route's `head().scripts` are dropped after hydration and could be injected again on a later navigation, starting a second tracker.
- **11:** no search text reaches Umami: a `beforeSend` hook removes `q` from page and referrer URLs and drops the title of a results page (it quotes the query) and of the page right after it (Umami can read the title before the next page has replaced it). Other parameters stay, so UTM sources and `?sort=`/`?page=` are kept. The `search` event is `{ query_length, results, locale }`, sent from the results page: once per query in a row, so Back to the results, a reload, a language switch or a later page isn't another search. Picking a suggestion goes straight to the design and isn't a search event. `store_click` is `{ design, platform, locale }` (`design` left out if a Store CTA block ever sits outside a design page), sent by the site's own click handler with a `keepalive` request: Umami's `data-umami-event` links hold the navigation until Umami answers.
- **11:** the privacy note has a "Visit statistics" section, and its intro now says the site "doesn't follow you around the web" instead of "doesn't track you".
- **11:** checked against a real Umami 3.5.0 behind the production Caddyfile's rules: page views (client-side navigation too) with referrer, UTM source and country, both events with their data, and no query text stored anywhere. Umami ignores headless browsers as bots, so automated visits never count. e2e uses a stand-in tracker on a second test server with analytics on.
- **13:** Strapi 5 treats every `uid` and relation field as per-locale and ignores `localized: false` on them. `locale-sync.ts` now keeps the slug in sync too, and the admin (`src/admin/app.ts`) makes slug and shared relations read-only outside English.
- **13:** missing locales: saving the English version creates every missing locale as a full copy. A copy whose text still equals the English text follows English (draft and publish) until someone edits it. Publishing English also publishes a locale that has no published version. Existing content is backfilled on startup. The owner chose this over a web-side fallback to English.
- **13:** uploads are limited to the formats every browser shows (JPG, PNG, WebP, AVIF, GIF, MP4, WebM) plus PDF. HEIC and QuickTime used to upload and then didn't display. Media fields say which formats they take, and how to reorder several files (drag in the picker's "Selected assets" tab, built into Strapi 5.64).
- **14:** the shared fields (slug, categories, primary category, tags) look like Strapi's own shared fields (kind, cover…): no "localized" icon, and read-only with a lock outside English. Store links have no label any more (the site names the platform) and an optional price with its currency (CZK, EUR, USD), shown in the button ("Free – Printables", "10 Kč – Náš e-shop"). Uploaded videos get their width and height from the file's header (`src/video-size.ts`), as Strapi measures images only.
- **11:** **live on 2 Dec 2026**: the owner added the site in Umami and put its ID in the VPS `.env` (`UMAMI_WEBSITE_ID`, runbook step 5.4) before approving the deploys. Checked in production: every page loads the tracker from `/_s/script.js` with `data-domains="gerhat.cz"`, `/_s/api/send` reaches Umami, other `/_s/` paths go to the website, and `/api/revalidate` is still 404 from outside. The owner's visit showed in Umami's Realtime view.
- **26:** the tabs are a small accordion of our own, not Radix Tabs or Accordion: one set of markup is a row of tabs or an accordion by CSS alone, and the panels are hidden `until-found` (Radix sets `hidden` itself). Following the accordion guidance, the triggers are buttons in headings without arrow-key navigation; each tab's panel follows its button, so from an open tab the Tab key reaches its content before the next tab.
- **19:** Google showed a globe next to results: Vite inlined the small `favicon.svg` as a `data:` URI, which Google's favicon crawler can't fetch, and `/favicon.ico` redirected to `/en/favicon.ico`. The icons now live in `apps/web/public/` (copied as they are, served before routing): the SVG, a `favicon.ico` rasterized from it (16/32/48 px; Google wants a multiple of 48) and a 180 px `apple-touch-icon.png` on a full white square (iOS rounds the corners itself).

---

# Gerhat Manufacturing – 3D-print design catalog (plan)

Project / brand name: **Gerhat Manufacturing** (site name in the Strapi Global single type, `<title>` suffix, Organization JSON-LD, package names `@gerhat/web`, `@gerhat/cms`). Domain: **gerhat.cz**.

## Context
Greenfield repo (`c:\workspaces\gerhat-manufacturing-web`, empty `main`). Goal: public, bilingual (EN/CS) catalog/portfolio of 3D-printable designs. No login, no checkout — items link out to an external store. Content is managed in a headless CMS so new items go live without commit/deploy. Two item kinds: **halo designs** (page composed from CMS blocks) and **standard designs** (fixed template). Light, clean-but-functional look (ref: prusa3d.com, eu.novritsch.com). Strong SEO, follows Chrome's **Modern Web Guidance 1.0** (Baseline-based agent guides, released Nov 2026). Deploy automated via GitHub.

---

## Decisions (confirmed)
TanStack Start · Strapi 5 in this repo (monorepo) · everything on own VPS (Docker Compose + Cloudflare free, deploy via GitHub Actions → GHCR → SSH) · both locales prefixed, **en default**.

## 1. Options compared

### Frontend framework
| | TanStack Start 1.x | Next.js 16 (App Router) | React Router 7 (framework) | Astro 5 + React islands |
|---|---|---|---|---|
| Maturity | 1.0 stable since 13 Oct 2026 – young ecosystem | Most mature | Mature, you know it | Mature, you know it (rouvy-web-astro) |
| Routing/types | Best-in-class type-safe routes, params, search params, loaders | Good, less strict | Good (typegen) | File-based, content-oriented |
| Rendering | SSR, streaming, static prerender, server functions; caching via HTTP headers / CDN | SSR/SSG/ISR + on-demand revalidate built in | SSR/prerender; caching via headers | SSG/SSR, zero JS by default – ideal for content |
| Hosting | Anywhere (Node, Vercel, Netlify, Cloudflare) via Vite/Nitro | Best on Vercel, OK on Node | Anywhere | Anywhere |
| Fit here | Very good; you wanted to try it | Good; only needed if choosing Payload CMS | Good, but nothing new to learn | Arguably the leanest for pure content; Radix needs islands |

**Recommendation: TanStack Start.** The site is read-heavy content; SSR + `Cache-Control: s-maxage, stale-while-revalidate` + CDN gives ISR-like behaviour without framework lock-in, and the type-safe locale-prefixed routing is a real win. Risk (young v1) is low for a site this size.

### CMS
| | Strapi 5 (self-host) | Payload 3 | Sanity | Directus |
|---|---|---|---|---|
| Hosting | Own Node + Postgres | Lives inside a **Next.js** app (admin); separate app if web is TanStack | SaaS (hosted Content Lake) | Own Node + DB |
| Halo page builder | Dynamic Zones + components ✔ | Blocks field ✔ (best DX, code-defined) | Arrays of objects ✔ | Many-to-any (clunkier) |
| Markdown | Rich text (Markdown) field ✔ | Lexical rich text (markdown via plugin/textarea) | Portable Text (not markdown) | Markdown field ✔ |
| i18n | Built-in plugin, per-field localization ✔ | Field-level localization ✔ | Document/field i18n plugins | Translations interface |
| Media/video | Media library, S3/R2 provider ✔ | Upload collections, S3 adapter ✔ | Images ✔, video needs Mux (paid) | ✔ |
| Cost | Free (self-host); Strapi Cloud ≈ $15–35+/mo, no free tier now | Free (self-host); Cloud ≈ $35/mo | Free tier, paid per seat beyond | Free self-host (<$5M revenue) |
| You know it | ✔ | – | – | – |

Git-based CMSs (Decap, Keystatic, TinaCMS) are excluded: content changes would mean commits + rebuilds.

**Recommendation: Strapi 5, self-hosted, in the same repo (monorepo).** Familiar, covers every requirement natively (dynamic zones, markdown, i18n, media). Monorepo lets the web app share generated CMS types; GitHub Actions uses path filters so CMS and web deploy independently. (Separate repo only makes sense if someone else will own the CMS.)

### Hosting & deployment (prices approx., Dec 2026 – verify at purchase)
| Option | Web | CMS + DB + media | Monthly | Notes |
|---|---|---|---|---|
| **A. All on your VPS** (recommended) | Node container | Strapi + Postgres containers, media on disk or Cloudflare R2 | **€0 extra** on existing VPS; new Hetzner ~€5–9 (prices rose 2026) | Cloudflare free plan in front (CDN, TLS, cache). Deploy: GH Actions → build images → GHCR → SSH `docker compose pull && up -d`. Optional Coolify/Dokploy (free, self-hosted) for push-to-deploy UI. |
| B. Vercel + VPS | Vercel **Pro $20/mo** (Hobby is non-commercial; a site linking to a store counts as commercial) | VPS as in A | ~$20 + VPS | Git integration out of the box, preview deploys per PR. |
| C. Cloudflare Workers + VPS | Workers free / $5 paid | VPS as in A | $0–5 + VPS | Cheapest edge; TanStack Start supports it; Node API limits to watch. |
| D. Fully managed | Vercel Pro / Netlify | Strapi Cloud (~$15–35+/mo) | ~$35–55+ | No ops, highest cost. |

Media storage: Cloudflare R2 (10 GB free, zero egress) via `@strapi/provider-upload-aws-s3` – keeps the VPS stateless for media and videos and makes backups simpler. Optional; local disk + volume backup works too.

### Testing (recommendation – lean, not ceremonial)
- **Vitest** – unit tests for pure logic: locale/route helpers, CMS → view-model mappers, SEO/JSON-LD builders, markdown rendering/sanitizing.
- **Storybook 9** – yes, worth it: every halo block is an isolated component with CMS-shaped props; stories double as visual docs for you when composing pages. Use `@storybook/addon-vitest` + `addon-a11y` so stories run as tests in CI.
- **Playwright** – small smoke e2e (≈10 tests): each page type renders in both locales, header dropdown keyboard nav, language switch keeps the same item, hreflang/canonical/meta present, axe a11y scan, 404. Runs in CI against the built app with CMS responses mocked by fixtures (MSW), plus optionally against staging.
- **Chrome DevTools MCP + Modern Web Guidance** for agent-driven inspection during development (Lighthouse, perf traces, layout checks at 375/768/1024/1280).
- Optional: Lighthouse CI budget on PRs.

---

## 2. Architecture (recommended stack)

```
gerhat-manufacturing-web/          pnpm workspaces + Turborepo
├─ apps/web        TanStack Start, TS, Tailwind v4, Radix UI, Storybook
├─ apps/cms        Strapi 5 (TS), Postgres, i18n (en, cs), upload → R2
├─ packages/cms-types  generated Strapi content types shared with web
├─ infra/          docker-compose.yml, Caddyfile (or Coolify config)
└─ .github/workflows  ci.yml, deploy-web.yml, deploy-cms.yml
```
- Web fetches Strapi REST (`populate` explicit, read-only API token) in route loaders on the server only; CMS URL never exposed to the client except media.
- Caching: HTML `s-maxage=300, stale-while-revalidate=86400` at Cloudflare; Strapi **webhook** on publish → small server route on web → Cloudflare purge (by URL / everything). Result: edits visible within seconds, no deploy.
- Images: Strapi responsive formats → `<img srcset sizes loading="lazy" decoding="async">` with width/height (no CLS); hero image `fetchpriority="high"`. Optional later: Cloudflare Image Transformations for AVIF/WebP.
- Video: uploaded MP4/WebM (`<video preload="none" poster>`), or YouTube/Vimeo block using a facade (lite embed) to protect LCP.

## 3. Routes & i18n
- Locale prefix always: `/en/...`, `/cs/...`. `/` → 302 by `Accept-Language`, fallback **en** (also `x-default`). Strapi default locale: en.
- `/{locale}` home
- **The URL is never translated.** Only the locale prefix differs. Route segments are fixed English words, and slugs are a non-localized field shared by both language versions. Example: `/en/category/organizers` ↔ `/cs/category/organizers`.
- `/{locale}/category/{slug}`: category list. The slug is flat and unique, so moving a category in the tree never breaks its URL; the breadcrumb shows the hierarchy. Typed, validated search params: `sort` is optional (`name-asc` | `name-desc`; **absent = default order**, invalid values are ignored) and `page` is optional (absent = 1).
- `/{locale}/design/{slug}`: item detail. The URL has **no category in the path** because an item can be in several categories, and that would create duplicate URLs. The breadcrumb uses the item's `primaryCategory`.
- `/{locale}/search?q=`: search results (`noindex`).
- `/{locale}/about` · 404.
- Canonical URLs drop `sort`; `page` stays in the canonical. Pagination uses real `<a>` links so crawlers can follow it.
- Language switcher: swaps the locale prefix and keeps the path and query. If the document has no translation in the target locale, the switcher links to that locale's home and `hreflang` is omitted for the missing locale.
- **Cookies: one only, and only after the visitor acts.** The URL decides the language, so there is no client-side state. A manual switch sets `lang=en|cs` (1 year, `SameSite=Lax`, `Secure`, no identifier). It is read only by the `/` redirect, ahead of `Accept-Language`. Because it stores a setting the visitor explicitly chose, it is exempt from consent under ePrivacy and needs no banner. A short "Privacy" note linked in the footer lists it and the cookieless Umami. Everything else is cookieless: Umami is cookieless, Strapi admin cookies stay on the CMS domain, and Cloudflare Bot Fight Mode stays off to avoid its `__cf_bm` cookie (that cookie is also consent-exempt if it is ever turned on).
- UI strings (buttons, labels): **Paraglide JS** (compile-time, typed, tree-shaken; official TanStack Start example) in `apps/web/messages/{en,cs}.json`. All editorial content from Strapi.

## 4. Content model (Strapi)
Collection types (localized unless noted; **`slug` is always non-localized**, unique and shared by all language versions):
- **Category**: name, slug, description (md), cover image, `parent` → Category (self-relation; `children` is the inverse), `order` (sibling order), `showInMenu`, seo. **Nested** with no hard limit, but the header shows 2 levels: top-level categories are the dropdown triggers and their children are the dropdown links. Deeper levels appear as sub-category chips on the category page.
- **Tag**: name, slug. Flat, cross-cutting attributes such as material, "no supports" or "gift". Shown on the item page and used to rank search results. No tag pages at launch, since they would be thin duplicate content.
- **Design**: kind (`halo` | `standard`), title, slug, excerpt, cover, gallery (media multi), description (markdown), **categories ↔ (many-to-many)**, **primaryCategory** → Category (for the breadcrumb and JSON-LD), **sortIndex** (integer, the "default" sort; lower comes first, ties fall back to title), tags ↔, storeLinks (repeatable: platform enum e.g. own store / Printables / MakerWorld, url, optional price + currency CZK/EUR/USD), specs (repeatable key/value: material, print time, supports…), seo, **body** (dynamic zone – rendered only for halo).
Single types:
- **Home** – hero, featured categories ↔, blocks dynamic zone (incl. repeatable design lanes).
- **About** – blocks dynamic zone.
- No separate Navigation type: the header is derived from the category tree (`showInMenu` + `order`), so a new category appears in the menu automatically.

**Categories vs. tags (decision):** keep both, for different jobs. Categories give the hierarchy, the navigation, and real landing pages with their own SEO copy, URLs and breadcrumbs. A many-to-many category relation already covers "item in several categories". Tags are flat and numerous, with no hierarchy or page content, so using them as categories would mean rebuilding the tree on top of them. Tags stay as lightweight attributes and could later become filter chips on category pages.

**Category listing logic** (web server, in `apps/web/src/lib/catalog.ts`):
1. Resolve the category and all its descendants from a cached category tree.
2. Fetch the published designs in that set for the locale, de-duplicated (an item in both a parent and a child category appears once).
3. Sort on the web server. With no `sort` param, the default order is `sortIndex` ascending; items without an index go last, and ties are broken by title. `name-asc`/`name-desc` compare localized titles with **`new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })`**, where the locale comes from the route. This gives correct order in any language, including future ones: Czech "ch" after "h" and "č" after "c", English case- and accent-insensitive, and "M3" before "M10". Database sorting is not used because Postgres collation depends on the server and ignores the page's language. The Node image ships with full ICU, which Node includes by default; a test confirms the Czech locale is actually available.
4. Paginate (24 per page). This is fine for catalogs up to a few thousand items; the result is cached per locale and category and invalidated by the Strapi webhook.
- Sort control: Radix Select (or a native `<select>` in a GET form, so it works without JS). Choosing "Default" removes the `sort` param; the other options set it. The choice persists in the URL.

## 4b. Search (header)
- Header: a search field (an icon button on mobile, opening a Radix Dialog). It is a plain `<form action="/{locale}/search">`, so it works without JS. With JS it shows instant results in a dropdown (combobox pattern: arrow keys + Enter) after 2 characters, debounced at 150 ms.
- Engine: **MiniSearch in-memory index on the web server**, one per locale, built from Strapi (title, excerpt, category names, tag names, plain-text description). It is rebuilt on the Strapi publish webhook and also every 10 minutes as a fallback. It handles prefix and fuzzy matching, boosts title matches, and **folds diacritics** (NFD normalization) so "sroub" finds "šroub". It is exposed as a server function, so no extra service and no index is shipped to the browser.
- Upgrade path if the catalog reaches thousands of items: a Meilisearch container plus the `strapi-plugin-meilisearch` sync plugin, with the same UI.
- Analytics: Umami event `search` with the query length (not the text) and the result count; zero-result searches are worth reviewing.
- **Global** – site name, logo, contact (email, address, company IDs), socials (platform name as free text + url), default seo.
Shared components: `seo { metaTitle, metaDescription, ogImage, noindex }`.
Halo blocks (one React component + story each): `hero`, `richText` (md), `mediaText` (split), `gallery`, `video` (upload | embed), `featureGrid` (icon from our SVG set + text), `specs`, `storeCta`, `quote`, `stepsTimeline`. Unknown block → skipped + logged, never crashes the page.

Standard design template: gallery (Radix Dialog lightbox) · title/excerpt · store links CTA · specs table · markdown description · tags · related designs (same category).

## 5. UI & design system
- Tailwind v4 `@theme` tokens: light neutral palette, one accent (Tailwind blue-800, chosen by the owner in 04), system/Inter-like variable font self-hosted, 4/8px spacing, generous whitespace, card grid.
- Radix: NavigationMenu (header dropdowns, keyboard + hover), Dialog (lightbox, mobile menu), DropdownMenu (language switch), Accordion (specs/FAQ), Tabs where useful.
- **Desktop first, mobile never broken.** Layouts are designed for desktop first, and every page must still work fully and look good on phones. Nothing may be cut off, overlap, overflow horizontally, or be unreachable by touch.
  - **Header:** full dropdown navigation on desktop. On small screens it collapses to logo, search icon and menu button, with navigation in a drawer (Radix Dialog). Hover is never the only way to open anything, since touch has no hover.
  - **Touch:** interactive elements at least 44×44 px on touch screens, with enough spacing between them.
  - **Layout:** product grid steps down from 4 columns to 3, 2 and 1. Container queries let cards adapt to their column width. Tables (specs) and wide content wrap or stack on narrow screens instead of scrolling the page sideways.
  - **Media:** responsive `srcset`/`sizes` so phones download smaller images. Galleries are swipeable, the lightbox supports pinch-zoom, and videos use `playsinline`.
  - **Inputs:** search input font size ≥ 16 px so iOS doesn't zoom, and `enterkeyhint="search"`.
  - **Performance:** Core Web Vitals are checked with the Lighthouse mobile preset as well as desktop.
  - **Verification:** each UI increment is checked at 1280 / 1024 / 768 / 375 in both locales: screenshots, no horizontal overflow, touch-target audit. Playwright runs a `mobile` project (Pixel 7) alongside desktop, and Storybook stories get a mobile viewport preset.
- Hand-made SVG icon set (`apps/web/src/icons/*.tsx`, `currentColor`, 24px grid): menu, close, chevrons, external-link, language, social (generic shapes only – no brand-logo reproductions beyond what you supply), material, clock, layers, support.
- No generated images or copy – placeholders are neutral boxes/lorem only in Storybook fixtures, real content from you.

## 6. SEO & Modern Web Guidance
- Install guides: `npx modern-web-guidance@latest install` (agent skills); follow Baseline-only features: native `<dialog>`/popover where Radix not needed, CSS container queries for cards, `:has()`, View Transitions for page nav (progressive), `text-wrap: balance`, logical properties.
- Per-route `head()`: title, description, canonical, `hreflang` en/cs/x-default, Open Graph/Twitter cards, `lang` on `<html>`.
- JSON-LD: `Organization`/`Person` (about + global), `BreadcrumbList` (category/item), `CreativeWork` or `Product` (+ `offers.url` only when a store link exists) for items, `ItemList` for category pages.
- `/sitemap.xml` (server route, both locales with `xhtml:link` alternates, lastmod from Strapi), `/robots.txt`, semantic HTML, one h1, real links in nav (crawlable), Core Web Vitals budget: LCP < 2.0 s, CLS < 0.05, INP < 200 ms; Lighthouse ≥ 95 all categories.
- Accessibility: WCAG 2.2 AA, focus styles, skip link, reduced-motion respect.

## 6b. Analytics (page views per page + where visitors come from)
| Option | Cost | Cookies / consent banner | Notes |
|---|---|---|---|
| **Umami, self-hosted on the VPS** (recommended) | €0 | Cookieless, no banner needed (GDPR-friendly) | Pages, referrers, UTM, countries, devices, custom events. Uses the same Postgres instance (separate DB), one more container. |
| Plausible Cloud | ~€9/mo | Cookieless | Same metrics, hosted in the EU, no upkeep. |
| Cloudflare Web Analytics | €0 | Cookieless | Already in front of the site; per-page views + referrers, but no custom events and coarser data. |
| Google Analytics 4 | €0 | Needs a cookie consent banner (EU) | Overkill here; hurts privacy and performance. |

Plan: Umami at `stats.<domain>`. The tracking script is served first-party through a web server route (`/_s/script.js`, `/_s/api/send`) so ad blockers drop less traffic. Track **outbound store-link clicks** as an event (`store_click` with design slug, locale and platform), so you can see which items send traffic to the store. Locale is visible in the URL path. Script loaded `defer`, under 2 KB, with no impact on Core Web Vitals.

## 6c. VPS (Ubuntu, x86_64)
- Images are built for `linux/amd64` on the standard GitHub runners, with no emulation needed.
- Approximate memory use: Strapi 0.5–1 GB, Postgres ~200 MB, web ~150 MB, Umami ~200 MB, Caddy ~30 MB. The VPS will have **4 GB RAM**, which is plenty of headroom. Add a 1–2 GB swap file as a safety net. Strapi is never built on the VPS.
- One-time setup (scripted in `infra/bootstrap.sh`): Docker Engine + compose plugin from Docker's apt repo; a `deploy` user in the `docker` group with SSH key login only; `ufw` allowing only 22/80/443; `unattended-upgrades`; optionally `fail2ban`; 80/443 optionally restricted to Cloudflare IP ranges.
- TLS: Cloudflare proxy (Full strict) with a Cloudflare Origin certificate in Caddy, or Caddy's automatic Let's Encrypt.
- Hostnames: `gerhat.cz` (web; `www.gerhat.cz` 301-redirects to it), `cms.gerhat.cz` (Strapi admin), `stats.gerhat.cz` (Umami). DNS on Cloudflare.

## 7. CI/CD (GitHub Actions)
- `ci.yml` (PRs): pnpm install → typecheck → lint (ESLint/Biome) → Vitest → Storybook tests → build → Playwright smoke.
- `deploy-web.yml` / `deploy-cms.yml` on push to `main` with path filters: build Docker image → push to GHCR → SSH (deploy key in GH secrets) → `docker compose pull <svc> && up -d` → health check. Strapi schema changes deploy with the CMS image; content stays in Postgres.
- Nightly Postgres dump + media (if local) to R2/off-site; Renovate/Dependabot.

## 8. Working process (applies to every increment)
1. **One branch and one PR per increment** (`feat/01-scaffold`, `feat/02-cms-model`, …), branched from up-to-date `main`. Never commit to `main` directly.
2. Implement, then **self-test on localhost**: typecheck, lint and tests pass; run the app (`pnpm dev`, plus Strapi/Postgres via `docker compose -f infra/docker-compose.dev.yml up`). Check the UI with Playwright/Chrome DevTools at 375/768/1024/1280 in both locales (screenshots, console errors, a11y). Then run `/code-review` on the diff myself and fix what it finds.
3. Commit, push, and open a PR with `gh pr create`: a description of what changed, how it was tested, and screenshots for UI changes. **No reviewers yet:** I stop and you review first. I address your feedback.
4. **Copilot loop, only after your go-ahead:** request Copilot (LITE effort), then poll the PR about every 2 minutes. Once the review is in, handle every Copilot comment: fix it, or reply explaining why it's not applicable. Push all the fixes together, then re-request Copilot review once per round, never after each push (each review costs 13 premium requests). Repeat until Copilot's latest review has no actionable comments, **capped at 2 Copilot reviews per PR**: after the second review, handle its comments and push, but don't request a third. Report anything left open to the owner.
4b. **No Claude/AI attribution** anywhere: no `Co-Authored-By` trailer in commits, and no "Generated with Claude Code" line in PR descriptions or comments. This rule goes into the repo's `CLAUDE.md` and my memory so it holds in later sessions.
5. Then I stop and report to you. **You approve and merge.** I never merge or approve. The next increment starts from the updated `main` after your merge.
6. **`docs/PLAN.md` in the repo** holds this plan and a phase checklist. Each PR ticks its phase (`- [x] 03 Web foundation: PR #12`) and adds a short note about anything that deviated from the plan. A ticked phase means "PR has passed your review and Copilot's, and is waiting for your merge" until you merge it.

**Bootstrap (approved):** create a **public** GitHub repo `gerhat-manufacturing-web` with `gh repo create`, then push one initial commit to `main` containing only `README.md`, `.gitignore` and `docs/PLAN.md`. Without that base, PRs can't be opened. Everything after that goes through PRs. Also enable branch protection on `main` (require PR + CI).

**Secrets hygiene (public repo):**
- `.gitignore` covers `.env`, `.env.*` (except committed `.env.example` files with placeholder values only), `*.pem`, `*.key`, `infra/secrets/`, Strapi `apps/cms/.tmp/`, `apps/cms/public/uploads/`, DB dumps (`*.sql`, `*.dump`), Playwright auth state, and `.claude/settings.local.json`.
- Strapi's `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET` and the DB password exist only in local `.env` and the VPS `.env`. CI uses GitHub secrets.
- Enable GitHub **secret scanning + push protection** on the repo. A `gitleaks` step in `ci.yml` and a pre-commit check catch leaks before they're pushed.
- Seed data, fixtures and screenshots contain no real tokens or personal data beyond what's public on the site.

## 8b. Increments (each = one PR)
| # | Increment | Done when |
|---|---|---|
| 01 | Monorepo scaffold: pnpm + Turborepo, TS strict, Biome, Vitest, Playwright, empty TanStack Start app with Tailwind v4 + Radix, Storybook, Modern Web Guidance install, CLAUDE.md, `ci.yml` | `pnpm dev` serves a hello page; CI green |
| 02 | Strapi app + dev compose (Postgres): all content types/components, i18n en/cs, public read-only token, seed with **structural placeholders only**, type generation into `packages/cms-types` | Admin runs locally, seeded data visible via REST |
| 03 | Web foundation: locale routing + `/` redirect + `lang` cookie, Paraglide, CMS client + fixtures (MSW), design tokens, SVG icons, header (NavigationMenu from category tree, language switch) + footer | Layout works in both locales on all breakpoints |
| 04 | Category page: nested categories, de-dup, sorting (collator), pagination, breadcrumbs, design cards | Sorting/nesting tests pass |
| 05 | Standard design page: gallery + lightbox, store links, specs, markdown, related items | Renders from fixtures and real Strapi |
| 06 | Halo design page: block renderer + all blocks with Storybook stories | Every block has a story + a11y pass |
| 07 | Home + About + 404 + privacy note | — |
| 08 | Search: MiniSearch index, header combobox, results page | Works with and without JS, diacritics folded |
| 09 | SEO layer: head helpers, hreflang, canonical, JSON-LD, sitemap, robots, cache headers | Lighthouse SEO 100, Rich Results valid |
| 10 | Production infra: Dockerfiles (amd64), prod compose (web, cms, postgres, umami, caddy), `infra/bootstrap.sh`, deploy workflows, backups, webhook → cache purge + search reindex | Deploys to the VPS from `main` |
| 11 | Analytics: Umami, first-party proxy route, `store_click` + `search` events | Events visible in Umami |
| 12 | QA pass + launch checklist; content entry by you | Lighthouse ≥ 95 all pages |
| 13 | CMS editing: shared slug/relations locked outside English, locale copies published with English, optional design video, hero media position, media format hints | Owner can edit in English only and translate later |
| 14 | Vertical videos: a horizontal/vertical toggle on Video (YouTube/Vimeo), uploads taller than wide shown at the same narrow width | A YouTube Short shows as a 9:16 player without black bars |
| 16 | Social links: the platform is free text (any network or store), shown in the footer as entered | Owner can add Reddit or a store without a code change |
| 17 | Rich design lane: a Home block with a title, text and a background image or video beside a design lane; the panel fades as the lane scrolls over it | Owner can add one in the CMS; it pages like a plain lane |

Increment 10 needs from you: VPS SSH access for a deploy user, Cloudflare account/DNS for gerhat.cz, R2 bucket, and GitHub secrets.

## 9. Verification
- `pnpm turbo typecheck lint test build` green; Storybook a11y addon clean.
- Playwright smoke in CI (both locales, all page types, lang switch, header keyboard nav, meta/hreflang assertions, axe).
- Vitest: sorting per locale (cs: "ch" after "h", "č" after "c"; en: case/accent-insensitive; numeric "M3" < "M10"), default order when `sort` is absent or invalid, descendant collection + de-duplication, diacritics-insensitive search ("sroub" → "šroub"), language switcher keeps the path.
- Playwright: sort switch changes the order and the URL; parent category includes items from its children; search works without JS (form submit) and with JS (dropdown + keyboard).
- Manual/agent: Chrome DevTools MCP Lighthouse on home/category/halo/standard at 375/768/1024/1280; Rich Results Test on item page; validate sitemap.
- Umami dashboard shows the page view and referrer for a test visit, plus a `store_click` event after clicking a store link.
- Publish an item in Strapi on staging → visible on site within cache window without deploy; webhook purge verified.
