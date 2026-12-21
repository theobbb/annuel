# Tenant PocketBase

From an initialized app, run `~/projects/templates/cms/new.sh .`. This creates
`pocketbase/` with a Docker setup and empty directories for tenant hooks and
migrations. The Docker build downloads the PocketBase version from
`pocketbase-version` and combines your files with the shared CMS bundle.

Keep your collection definitions and business rules in `pb_migrations/` and
your custom hooks in `pb_hooks/`. Use unique filenames. The build rejects files
with the same name as a shared file. The shared integration creates the
`editors` auth collection on new databases. PocketBase applies pending
migrations on startup.

## Annuel schema

Tenant migrations run after the shared CMS migrations:

- `1797422400_annuel_initial_schema.js` imports the legacy collection structure,
  preserving collection IDs, fields, indexes, relations, and file configuration.
  It replaces PocketBase's default `users` auth collection only when empty.
- `1797422401_annuel_cms_compatibility.js` adapts access to verified `editors`,
  adds `project_tags` and the optional `projects.tags` relation used by the CMS,
  and locks the legacy `sessions` and `users` collections to superusers.

Verified editors can manage all Annuel content, including years and drafts.
Public readers can access published students and projects in published years;
draft years, their members/sponsors/statistics, and draft records are hidden.
The existing project file fields and metadata remain unchanged.

Import existing records and uploaded files into this initialized schema while
preserving record IDs and file paths. Do not import the legacy collection
definitions over the new schema: that would restore its old access rules.
Legacy CMS session records do not grant access; create a verified `editors`
account for the new CMS. No content or editor credentials are seeded by the
tenant migrations.

Public student submissions are not enabled by this migration. Content writes
require verified editors, and `CMS_PUBLIC_COLLECTIONS` remains unset by default.
The old public submission workflow needs its own permission and integration
work before enabling it. The frontend/CMS API origins are not switched here.

The combined shared and tenant migrations were tested on PocketBase 0.42.2,
including editor authentication, schema discovery, content CRUD/publication,
public visibility, and rejection of anonymous writes and legacy authentication.
Keep released migrations unchanged; add a corrective migration for future
schema or permission changes.

## Global search

Deploy the search hooks and `1797422402_annuel_search.js` together. On startup,
the migration adds hidden `projects.search_title` and `students.search_name`
fields and backfills existing records without modifying content timestamps.
Record-create and record-update hooks maintain these fields for subsequent
editor changes and API imports. The versioned `annuel-search-v1.js` normalizer
is also used by the migration; retain it when introducing a future version.

`GET /api/annuel/search?q=ecole&page=1` returns 20 projects per page across all
published years. Only project titles and names of published student records
are searched. Descriptions and other metadata are excluded. Results expose
only project IDs, titles, years, thumbnails, and published contributor names.
Draft projects, draft students, and unpublished years remain excluded even
when the caller is an editor.

Matching folds case, accents, Unicode compatibility characters, apostrophes,
hyphens, whitespace, and French ligatures. All query words must match a title
or that title plus one contributor; words cannot be assembled from different
contributors' names. Separator-free variants such as `damore` also match
`D’Amoré`. Ranking prefers exact title/name matches, then word prefixes, then
other substrings, with stable year/title/ID ordering. Typo correction is not
included. Queries are bounded to 200 characters and 12 distinct words, and all
query values are bound SQL parameters.

The endpoint queries PocketBase directly with pagination; it does not fetch
the whole archive into the frontend or maintain a separate server cache.
Substring matching scans the normalized text, which is appropriate for the
current archive size; it is not an FTS index. Student renames are reflected
through relations without rewriting all associated projects. If importing
data using direct SQL instead of the record API, normalized fields must be
rebuilt as part of that import because direct SQL bypasses record hooks.

Deploy PocketBase first, then build/deploy the frontend with
`PUBLIC_POCKETBASE_URL=https://api.annuel.3xw.ca`. The frontend route is
`/recherche?q=…`; it displays an unavailable message until the endpoint is
deployed. Changing the public environment variable requires a frontend rebuild.

Run the isolated regression suite against the pinned binary:

```sh
python3 pocketbase/tests/search_test.py /path/to/pocketbase
```

The suite creates a temporary database and localhost server, verifies the
backfill, matching, ranking, pagination, visibility, and edit hooks, then stops
the server and removes its database. It does not use the deployed instance.

### Year selection and student results

Deploy `annuel-search-v2.js` with the updated `annuel-search.pb.js` route before
deploying the updated frontend. Keep `annuel-search-v1.js`: the record hooks
and original backfill migration still use its normalizer. This update needs
no additional database migration or rebuild of the normalized fields.

The endpoint also accepts an optional `annee=2026` parameter, which filters
both result groups. Student results include matching published profiles even
without projects. Programme filtering is not part of search.

Years appear as a horizontally scrollable row of pills, including “Toutes
les années.” The active pill is filled and marked with `aria-current`;
ordinary links keep year selection usable without JavaScript. Changing the
year resets project and student pagination.
The response retains the existing project pagination and adds a `students`
object with `items`, `totalItems`, `totalPages`, `page`, and `perPage`. Student
results use six records per page and the independent `student_page` parameter.
Project results still use twenty records per page and `page`. The frontend
resets both page parameters when changing a query or filter.

The search UI highlights normalized matches in the original text, retaining
accents, combining characters, and ligatures. It keeps existing results
visible during updates and signals progress through a status message and
`aria-busy`. Explicitly submitted queries and filter changes remain in browser
history; subsequent keystrokes update a provisional entry. SvelteKit's history
scroll restoration and form snapshots retain the query, filters, page, and
position when returning from a profile or project.

Run highlighting tests with Node's TypeScript stripping support:

```sh
node --experimental-strip-types --test tests/search-highlight.test.mjs
```

## Coolify

1. Create a Git-backed Docker Compose application. Set **Base Directory** to
   `/pocketbase` and **Docker Compose Location** to `/docker-compose.yml`.
2. Add migrations defining your collections and record access rules.
   The shared schema hook discovers non-system base and view collections for
   verified editors. Public forms can opt into a separate metadata allowlist
   with `CMS_PUBLIC_COLLECTIONS`.
3. Route your HTTPS API domain to `pocketbase` on port `8090` and deploy.
   Check that `/api/health` returns 200 and that an unauthenticated
   `/api/cms/schema` request returns 401.
4. Use the PocketBase setup screen or run
   `./pocketbase superuser create YOUR_EMAIL YOUR_UNIQUE_PASSWORD` once from
   the deployed container terminal. Create a verified record in `editors`
   for CMS sign-in.

The tenant Docker build refreshes the shared `v1` bundle on each deployment.
If the GHCR package is private, configure pull access on the Coolify builder.

The named volume `pocketbase_data` contains the database and local uploads.
The SvelteKit frontend can deploy separately and use `POCKETBASE_URL` to
point at the PocketBase API.

## Loading indexes

`1797422403_annuel_loading_indexes.js` adds composite indexes for published year catalogs/counts, student programme totals and team ordering. It changes no records or access rules and requires no new hooks. Deploy it with the tenant migrations; the existing startup process applies it. The SvelteKit loading optimizations work with the existing API before the migration, but indexed queries become available after it runs.

## Stable public slugs

Deploy `1797422404_annuel_slugs.js` with the new slug hooks and search v3 route before the frontend. It backfills project/student slugs and adds unique `(year, slug)` indexes while retaining original IDs, files, other fields and timestamps. Keep `annuel-slugs-v1.js` versioned: the migration requires it.

`annuel-slugs.pb.js` generates French-friendly ASCII slugs automatically on create and preserves the stored slug on updates. Submitted slug values are ignored. Collision allocation and persistence share a write transaction, with the unique index as the final constraint. Numeric suffixes handle duplicate names; legacy IDs are reserved so old ID URLs cannot resolve to another record. No CMS form changes are needed. The shared record publication/access rules remain unchanged.

The SvelteKit frontend resolves routes by year and slug, and redirects legacy ID URLs with status 308 while preserving query parameters. Search v3 adds slug fields to project, student and contributor results; v1 and v2 remain for compatibility and older migrations.

The disposable `search_test.py` suite also checks backfill integrity, duplicate slugs in existing data, immutable edits, cross-year uniqueness, ID reservations, concurrent submissions and search slug payloads.
