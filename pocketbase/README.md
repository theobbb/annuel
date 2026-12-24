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

Student accounts and new-edition preparation are added separately by
`1797422405_annuel_student_accounts.js` and `annuel-accounts*.js`, described below.
The old anonymous draft registry is retired. Keep `CMS_PUBLIC_COLLECTIONS` unset;
the new student interface does not need public schema discovery.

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

## Student CMS and edition preparation

Deploy `1797422405_annuel_student_accounts.js`, `annuel-accounts.js`, and
`annuel-accounts.pb.js` together, then deploy the shared CMS and rebuild the
Annuel frontend. Released migrations are unchanged. No existing records are
claimed or rewritten, and no account credentials are seeded.

The CMS Annuel tenant uses `https://api.annuel.3xw.ca`. Editors sign in at `/auth`
with a verified `editors` email/password account, just as for LexPol. Provision
the technical web person's verified editor record through the PocketBase
Dashboard if it does not already exist. Verified editors retain full content CRUD
across every year; they do not need a legacy `role` value.

From the year-management page linked by the year selector in `/data`, initialize a **new** year. The transaction creates an unpublished
`years` record and a private `annuel_editions` record. Portrait imports are also available for existing and published years. Creation
opens `/data/{year}/preparation`: a saved, independent checklist for edition visuals,
registration, profiles/projects, the team/partners, and review. Publication is
controlled in the year's configuration. Programme and role reference data stay
shared across years rather than being duplicated.

The preparation screen provides `/public/register?token={year.id}` and an
open/closed registration switch. The link redirects to `/public/{year}/register`.
Closing registration blocks new accounts immediately; existing accounts can
still sign in at `/public/{year}/login`, and reopening restores the same link.
`1797422408_annuel_year_registration.js` removes the former stored registration
secret while preserving initialized editions and their registration settings.
Deploy this migration and the updated account hook together before the CMS.

`1797422406_annuel_student_password_minimum.js` sets the `student_accounts`
password field minimum to **8 characters**. Registration relies on PocketBase
field validation rather than duplicating length rules in hooks or forms. Deploy
this corrective migration and the updated registration hook together; existing
accounts are unchanged. Editor policy is maintained separately by the shared
CMS bundle (editor password minimum migration `1794902400`).

Registration creates an unverified `student_accounts` email/password auth record,
then signs the student in at `/public/{year}/student/claim`. No profile is created
at signup. Students first claim one unclaimed, direct profile from their year or
create a missing profile without a portrait. Claiming runs in a transaction,
preserves IDs, portraits and existing project credits, and cannot be repeated by
that account. A claimed record cannot be claimed by another account. Student
profile creation/deletion through the generic records API is editor-only; admins
can correct claims. Students cannot access CMS editing or upload routes before
onboarding is complete. Registration closing does not block existing accounts
from completing onboarding or signing in.

No email verification, device restriction, or manual approval is required. One
email identifies one account; the database enforces one profile per account. The
profile's public contact email is separate from the private login email. No legacy
user credentials are migrated.

Students edit `/public/{year}/student/profile` and create/edit/delete their own projects
under `/public/{year}/student`. Students credited on another person's project see it
marked **lecture seule**. PocketBase rules and request hooks enforce ownership,
fixed account/year relations, same-year credits, and direct records; these are
not UI-only permissions. The creator remains credited. Anonymous readers see
only non-draft records in published years. Students can keep editing after launch.
Only admins delete student profiles or reassign their owners.

Student project descriptions use the shared Markdown editor. The session controls
accept a four-digit year and Automne/Hiver/Été; the CMS validates these and stores
`YY.0`, `YY.1`, or `YY.2` respectively in the existing text field (for example,
2027 Été becomes `27.2`). PocketBase continues to validate record fields.

Media are saved directly on records: retained filenames and matching metadata
are reordered together, deleted files are removed, and new uploads are appended.
The public frontend can render direct video files as well as existing Mux media.
The student editor restores the shared File field, drag-and-drop ordering, and
five-column visual layout controls. Videos use the existing Mux processing
component and save canonical `mux_playback_id` metadata. This needs the CMS Mux
credentials and the authenticated student upload routes. Direct MP4 files remain
renderable for existing records. Files keep
the schema's existing unprotected setting: unpublished records are hidden from
public queries, but a known direct media URL can still be fetched.

Admin and student sessions use separate HttpOnly cookies (`pb_auth` and
`pb_student`) and can coexist. Student pages and setup endpoints use no-store
responses; student pages also suppress referrers. The CMS Compose deployment
sets `BODY_SIZE_LIMIT=512M` for multipart uploads. Ensure the reverse proxy permits
the intended upload size too. `CMS_ANNUEL_POCKETBASE_URL` is an optional CMS
runtime override for isolated development; it defaults to the tenant URL above.

Run all backend regressions against a disposable database:

```sh
python3 pocketbase/tests/search_test.py /path/to/pocketbase
```

To also exercise registration, login, profile/project editing, the admin roadmap,
and separate session cookies through the built CMS, build CMS first and pass the
monorepo root. The runner combines the actual shared bundle with tenant files and
starts both apps on temporary localhost ports; it never uses deployed data:

```sh
pnpm --dir /path/to/mono-codex --filter cms build
python3 pocketbase/tests/search_test.py /path/to/pocketbase /path/to/mono-codex
```

If registration still responds with the old “12 à 72 caractères” message, redeploy
this PocketBase service with the current tenant hooks and migrations. The service
runs with `--hooksWatch=false`; a frontend/CMS rebuild alone does not replace the
running registration hook. The shared editor policy also requires the current
`cms-pocketbase:v1` bundle, refreshed by the tenant Docker build.

## Retired student fields and restored editors

Deploy `1797422407_annuel_student_fields.js` with the updated account hooks, then
rebuild CMS and the public website. This intentionally removes `students.description`
and `students.pronouns`, including their stored values. The `headshot` file field
and existing portraits are retained. Students have no portrait control, and
PocketBase rejects their uploads, replacements, and removals; verified editors
continue to manage portraits through the normal student editor.

`GET /api/annuel/student-schema` requires a student account and returns actual
field metadata for students, projects, programmes, and programme types. It omits
auth collections, hidden/owner fields, and student headshots. The CMS uses it for
its standard relation pickers and File widgets, preserving schema validation.
The student client has an in-memory auth store so relation queries cannot replace
an admin tab's client session. Existing HttpOnly cookies remain separate.

Programme and co-creator pickers retain search and record previews. Project files
keep drag-and-drop ordering and the five-column arrow/width controls with captions;
file identity keeps layout and video metadata attached during reordering/removal.
The project background and edition accent use the shared color picker.

## Public website preview

The public SvelteKit app treats `annuel.3xw.ca` and development as preview mode;
`annuel-design.uqam.ca` keeps published-only access. Deploy migration
`1797422409_annuel_preview_reads.js`, hook `annuel-preview.pb.js`, and the updated
`annuel-search-v3.js` together. Set the same private `ANNUEL_PREVIEW_TOKEN` in
PocketBase and the website runtime (and the website's local `.env` for dev).
The Compose service forwards this variable; an empty value disables backend
preview access. Never put it in public environment variables or browser code.

The middleware strips externally supplied read markers and establishes a trusted
marker only on GET requests carrying the configured credential. Collection rules
grant that marker reads of years, direct students/projects, memberships, sponsors,
and program stats. Existing write/account permissions are unchanged. Expansion
and search follow the same preview visibility. Legacy draft records remain hidden.
The preview hostname is intentionally public; the credential limits direct API
access to unpublished content to the website server. See the root README for
hostname, cache and indexing behavior and the optional website integration suite.

## Portrait import and onboarding

Deploy `1797422410_annuel_student_imports.js`, `annuel-student-imports.pb.js`,
`annuel-student-imports.js`, and the updated `annuel-accounts.pb.js` together before
CMS. The migration closes new registrations until an import is completed;
existing profiles, accounts, credits, portraits and publication states are kept.
New editions start with registration closed. `students_imported` records a
successful import and cannot be checked off manually through the preparation API.

Admins use `/data/{year}/students/import`, linked from Students and Preparation,
for every year, including published years. Multiple images and ZIP archives can
be mixed. The browser extracts images, ignores hidden/macOS metadata, and proposes
names using an optional exclusion regex, a separator (blank means whitespace),
and name order. The next screen previews each photo with editable names. Existing
or repeated names require an explicit choice: attach to an existing profile or
create a distinct namesake. Attaching only changes the portrait, preserving all
other data. The server rechecks duplicates, target years and permissions before
saving the whole batch in a transaction. PocketBase validates names and files.

The UI accepts up to 1000 photos / 400 MiB of extracted images; the upload endpoint
permits 512 MiB including multipart overhead. Configure the PocketBase reverse
proxy for the intended batch size. Successful imports create unclaimed direct
profiles or attach portraits, mark the edition ready, and keep publication and
registration switches unchanged. Importing a legacy year creates its private
edition settings with registration closed. Admins can then enable registration.
Unclaimed profiles remain creditable and appear publicly when their year is
published; neither an account nor a claim is required for public display.

## Required project media

Deploy `1797422412_annuel_required_project_media.js` to require at least one file
in `projects.files`. PocketBase enforces the same field validation for admin CMS,
student CMS, and direct API saves. The optional `thumbnail` field does not satisfy
this requirement, and removing the last media file is rejected. No matching
client-side rule is needed; the CMS displays PocketBase's validation error.

Existing empty projects keep their IDs and content. They must receive a media
file before their next successful save. The migration does not add placeholder
files or change publication.
