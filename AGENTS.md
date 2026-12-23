# Annuel development conventions

## Project boundaries

- `src` is the public SvelteKit website. `pocketbase/pb_migrations` and
  `pocketbase/pb_hooks` contain Annuel's tenant schema and business rules.
- Both the admin and student CMS interfaces live in
  `../mono-codex/apps/cms`, not in this public website. Read
  `../mono-codex/AGENTS.md` before editing that repository.
- Shared CMS hooks are maintained in `../mono-codex/apps/cms/pocketbase` and
  incorporated by Annuel's PocketBase Docker build. Keep tenant-specific
  ownership, registration, and edition rules in this repository.

## UI, TypeScript, and Tailwind

- Always use **`snake_case`** for names you define in code.
- Always reuse available library UI components whenever possible. In the CMS,
  import controls from `@repo/ui/*` and behavior from `@repo/core/*`; inspect
  existing components/examples before creating new widgets. Follow the monorepo's
  shared field labels, validation feedback, and confirmation dialogs.
- The public website does not depend on `@repo/ui`. Reuse its existing
  `src/lib/ui` components and established presentation patterns. Do not add a
  cross-repository import or a dependency merely to imitate CMS styling.
- Prefer TypeScript modules and `<script lang="ts">` in Svelte components.
  Use generated route types and existing PocketBase/model types. Keep JSVM hooks
  and migrations as JavaScript, as required by PocketBase.
- Use Tailwind utilities and existing theme tokens whenever possible. Avoid
  duplicated control styling, global element overrides, and new scoped CSS when
  utilities or shared components already cover the need. Reserve inline/scoped
  styles for narrow cases such as dynamic media geometry.
- Preserve existing editor capabilities when changing authentication or workflows:
  use the shared File editor, searchable relation pickers, color picker, and visual
  five-column media layout rather than replacing them with simpler controls.
- Preserve Svelte 5 runes conventions and derive record/year-dependent values
  from props so navigation does not leave stale state.

## Data and permissions

- Treat PocketBase field definitions and collection rules as the source of truth
  for validation. Let validated record saves enforce password lengths, required
  fields, email formats, and other schema constraints. Avoid copying those limits
  into hooks, form actions, labels, or HTML attributes; if client hints are needed,
  derive them from schema metadata. Keep custom checks for business rules that
  the schema cannot express, and surface PocketBase validation messages.
- Admins authenticate through the shared verified `editors` auth collection;
  students authenticate through Annuel's separate `student_accounts` collection.
  Keep their sessions and permissions independent.
- Student CMS routes use `/public/{year}/…`; registration links use the year
  record ID via `/public/register?token={year.id}`. Preserve the edition's
  registration toggle independently of existing students' access.
- The student project session UI validates a four-digit year and term in the CMS,
  then stores `YY.0` (Automne), `YY.1` (Hiver), or `YY.2` (Été) as text.
- Enforce ownership and year restrictions in PocketBase rules/hooks, not only in
  UI controls. Student records are edited directly; do not reintroduce anonymous
  submissions, copied drafts, or manual approval/merge workflows.
- Public website preview is enabled only for `annuel.3xw.ca` or development.
  Keep PocketBase preview credentials server-only, preview reads out of public
  caches, preview responses non-indexable, and the official domain published-only.
- Student registration creates credentials only. Onboarding claims an unowned
  profile or creates a missing profile through the transactional claim endpoint.
  Preserve portrait/record IDs and project credits. Never recreate profiles on
  signup or allow students to reassign claims or upload their portraits.
- Portrait imports are reviewed, transactional, and available for every year.
  Registration opens only after a successful import; keep publication separate.
- Keep released migrations immutable. Add a new migration for schema or rule
  changes. Preserve existing record IDs, slugs, relations, and uploaded filenames.
- Never seed real credentials, print secrets, or mutate the live database for
  tests. Keep unrelated working-tree changes intact.

## Validation

- Run `npm run build` for website changes. Use targeted existing tests when
  changing behavior; format only the files you touch.
- Backend regressions run on a disposable database:
  `python3 pocketbase/tests/search_test.py /path/to/pocketbase`.
- To verify the built CMS with Annuel, first build CMS in the monorepo, then run:
  `python3 pocketbase/tests/search_test.py /path/to/pocketbase ../mono-codex`.
  This combines shared and tenant hooks and exercises temporary localhost
  instances. Check real form payloads when changing UI controls, particularly
  repeated checkboxes, file uploads, and read-only collaborator projects.
- Distinguish existing unrelated check failures from new failures in reports.
