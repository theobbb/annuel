# sv

## Preview website

The same SvelteKit deployment serves two modes, selected by the request hostname:

- `annuel-design.uqam.ca`: published years only, normal public caching and SEO.
- `annuel.3xw.ca`: all years, with a small link to the official website in the root
  layout. Preview pages, search, counts, archives and related records use the same
  components and URLs. This domain is intentionally readable by anyone.
- Development: the same unpublished-year access, without the banner.

Preview reads bypass server caches and send `Cache-Control: private, no-store`.
All preview responses carry `X-Robots-Tag: noindex, nofollow`; HTML also declares
`noindex`. Preview has no sitemap. Its `robots.txt` allows crawling so search
engines can read the noindex headers. Public canonical URLs continue to point to
`https://annuel-design.uqam.ca`. Existing legacy draft copies stay hidden.

Deploy `1797422409_annuel_preview_reads.js`, `annuel-preview.pb.js`, and the updated
`annuel-search-v3.js` in PocketBase before deploying the website. Set the same
non-empty, private `ANNUEL_PREVIEW_TOKEN` in **both** the website's runtime
configuration and PocketBase's runtime configuration in Coolify. Local development
also needs this variable in `.env`, matching the PocketBase instance it uses.
Never prefix this credential with `PUBLIC_`. No editor/superuser credentials are
needed: this credential grants content reads only, with no write permissions or
access to account/edition collections. Without the website credential, preview
returns a non-indexable 503; normal published browsing stays available.

Keep both domains routed to the same app. Leave adapter-node's `ORIGIN` unset so
SvelteKit can use each request's actual hostname; configure trusted forwarded
headers only if the reverse proxy requires them. No second deployment is needed.

The disposable integration suite can build and test both hostnames and dev mode:

```sh
ANNUEL_WEBSITE_TEST=1 python3 pocketbase/tests/search_test.py /path/to/pocketbase
```

This builds the local website with the temporary API URL for the test. Run
`npm run build` afterward to restore a build using your normal environment.

## Global search

The shared header opens a native modal search drawer from any page. Desktop uses a side panel; small screens use the full viewport. The drawer uses native HTML root scrolling while the background page stays fixed at its saved position. There is no nested vertical scroll container. Escape, the close button, and the backdrop close the drawer. Browser Back closes it, and returning from a result restores the query, pagination, and results scroll position.

Drawer navigation uses SvelteKit shallow history with `recherche=1` and `recherche_*` query parameters, leaving collection parameters and seeded ordering intact. Requests go through `/api/recherche` to the existing PocketBase search hook. The app keeps up to 12 successful result sets in memory for navigation restoration; nothing is written to disk. Search is available exclusively through the drawer; there is no standalone `/recherche` page.

The search drawer requires rebuilding the SvelteKit app and no additional search hook deployment.

## Public slugs

Project and student routes use a stored `slug` scoped to the record's year. French accents and decomposed Unicode are normalized; ligatures become `oe`/`ae`, apostrophes are removed, and punctuation becomes hyphens. Duplicate names receive `-2`, `-3`, etc. Slugs are assigned automatically by PocketBase, cannot be overwritten by submitted values, and stay stable when titles/names change. A move to another year keeps the slug unless it collides there. Empty normalized names use `projet` or `finissant`.

`1797422404_annuel_slugs.js` adds the fields, backfills records in ID order without changing other fields/timestamps, and creates unique `(year, slug)` indexes. No CMS interface changes are required. IDs remain the keys for relationships, files, member roles and database operations. Legacy ID routes permanently redirect (308) to the canonical slug route while preserving query parameters. Cards, search, contributor links, credits and seeded next-project navigation use slugs and the record's own year.

Deploy the new migration together with `annuel-slugs.pb.js`, `annuel-slugs-v1.js`, `annuel-search-v3.js` and the updated `annuel-search.pb.js` **before deploying the frontend**. Retain the earlier search helpers and migrations. The normal startup migration process performs the backfill; no data reimport is needed.

## Loading and lightbox history

Opening the lightbox adds one shallow history entry. Changing media replaces that entry while retaining `?media=…`; browser Back and the close button return to the underlying project. Direct media URLs establish the same return entry after hydration. Media changes do not fetch page data.

Public reference data, year summaries, homepage lists and collection catalogs share a bounded, per-process memory cache (64 entries, 30 seconds after each successful load). Concurrent requests share the same load, errors are retried, and preview/development bypass the cache. CMS changes can take up to 30 seconds to appear in these lists in production. Detail pages and search requests remain uncached. Nothing is written to the filesystem.

Homepage project lists fetch only titles and IDs. Collection and related-project cards keep at most four preview images with minimal contributor fields; full media metadata is fetched only on project detail pages. Independent detail requests run in parallel, and year counts request one ID rather than full records. Videos initialize HLS when they approach the viewport.

Deploy `pocketbase/pb_migrations/1797422403_annuel_loading_indexes.js` through the usual PocketBase startup migration process, then rebuild the frontend. The migration adds indexes only; no new hooks or data import are needed. The frontend also works before those indexes are installed. Full-year client catalogs remain intentional to preserve filtering, pagination and seeded ordering.

Checks:

```sh
node --experimental-strip-types --test tests/*.test.mjs
python3 pocketbase/tests/search_test.py /path/to/pocketbase
npm run build
```

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv create --template minimal --types ts --add prettier tailwindcss="plugins:none" --install npm app
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## SEO and replacement deployment

The canonical origin is `https://annuel-design.uqam.ca` (`src/lib/seo.ts`). Metadata, canonical links and JSON-LD are rendered on the server for every page, with project images and student portraits where available. Drawer/media/tracking parameters are excluded from canonical URLs. Paginated project pages retain their page number (and list view where its page size differs); programme/team/local-search variants use `noindex, follow`. Seeded ordering is unchanged. Every published record is also linked from its year homepage and included in `/sitemap.xml`, independently of collection pagination.

The sitemap reads only public IDs, slugs and years, excludes drafts and unpublished years, and is cached in server memory for five minutes. No filesystem cache, CMS changes or extra PocketBase hooks are required. `/robots.txt` advertises the sitemap and permits crawling, including images and normal search/AI crawlers. API search responses are marked `noindex`.

Before replacing the existing site:

- Deploy the slug migration/hooks first, as documented above. Preserve existing record IDs, uploaded filenames and year IDs when copying data: old project/student ID URLs must still resolve through their existing **308** redirects to text slugs. Keep these redirects for at least a year, preferably indefinitely. Unknown records and editions return genuine **404** responses.
- Configure Coolify/reverse proxy for HTTPS at `annuel-design.uqam.ca`, with adapter-node `ORIGIN=https://annuel-design.uqam.ca`. Redirect alternate public hosts and HTTP to this origin at the proxy. Protect preview deployments from indexing through access controls or an `X-Robots-Tag: noindex` response header.
- Compare an export of old indexed URLs (Search Console, analytics or the old sitemap) with the new routes. Add specific redirects for any additional retired routes with equivalent destinations; avoid redirecting every missing page to the homepage. Keep old public media URLs working or redirect them to their corresponding copied files.
- Submit `https://annuel-design.uqam.ca/sitemap.xml` in Google Search Console and Bing Webmaster Tools after launch. Check representative old ID URLs, canonical tags, rendered pages and 404 reports. The domain is unchanged, so a Search Console Change of Address request is unnecessary.

No special AI-only markup or `llms.txt` is needed: discoverable links, server-rendered text, meaningful images and accurate structured data provide the foundation. This implementation follows [Google's AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [URL migration guidance](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). Indexing and ranking still depend on crawling and the published content.

### Image loading

`media/image.svelte` and `media/gif.svelte` share `media/image-loader.svelte`. For a direct URL, use `ImageLoader` with normal image attributes. Pass `aspect_ratio` or `width` and `height` to reserve its shape, or use `class="h-full"` inside an already sized container. `class` and `style` apply to the frame; `image_class` applies to the image. Object fit and position inherit from the frame.

The frame shows an inset ring while loading and on failure. Every successful entrance fades in, including cached images and source changes. `reveal` pairs the fade with the portraits' slide and scale. Reduced motion shortens both effects. `--image-enter-duration` controls duration and `--image-ring` controls the outline.
