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
