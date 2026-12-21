# sv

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

Public reference data, year summaries, homepage lists and collection catalogs share a bounded, per-process memory cache (64 entries, 30 seconds after each successful load). Concurrent requests share the same load, errors are retried, and development bypasses the cache. CMS changes can take up to 30 seconds to appear in these lists in production. Detail pages and search requests remain uncached. Nothing is written to the filesystem.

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
