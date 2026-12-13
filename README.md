# A Picture Is Worth 1000 Words

A literary website pairing photographs with original stories, with multilingual reading, reader accounts, reactions and moderated comments.

Live site: https://www.pictureonethousandwords.com

## Development

The Next.js site is hosted on Vercel. Develop on `users-test`; `main` is the production branch. GitHub Pages has been retired.

Use Node.js 24 and npm. Run:

```sh
npm ci
npm run dev
```

Create an untracked `.env.local` with the project's public Supabase configuration:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-KEY
```

Never put a service-role key, secret key or access token in a NEXT_PUBLIC variable or commit it to Git. Open http://localhost:3000. Google sign-in requires the exact local or preview origin plus /auth/callback to be allowlisted in Supabase.

## Project structure

- `app/`: Next.js routes, metadata, styles and authentication callback.
- `components/`: gallery, reader, navigation and community UI.
- `contexts/`: authentication, authorization and language state.
- `lib/stories.js`: story catalog and metadata.
- `public/stories/`: original story text.
- `public/images/`: original photographs.
- `public/translations/`: human story translations.
- `lib/i18n/`: interface dictionaries.
- `scripts/`: story content validation, photograph mapping generation and translation validation.
- `tests/`: catalog-driven browser regression and accessibility tests.

## Publishing a story

1. Add the original UTF-8 text as `public/stories/<slug>.txt`, with blank lines between paragraphs.
2. Add the photograph under `public/images/`.
3. Append a catalog entry in `lib/stories.js` with file (slug), title, author, category, image, alt, credit and translations. Preserve existing slugs and ordering for old links.
4. For a human translation, add `public/translations/<language>/<slug>.txt` with the translated title on the first line and story text below; register the translator in the catalog.
5. Run `npm run validate:stories`, then follow the verification steps below. Review the story, photograph, translation (if available), gallery card and Vercel preview before publishing.

Word counts, static photograph imports, gallery counts, sitemap entries and browser story coverage are derived automatically from the catalog. No manual photograph imports or browser count updates are needed. Preserve existing slugs and ordering; append new entries to keep historical numbered links stable.

The generated `lib/story-images.generated.js` is ignored by Git and recreated before `npm run dev`, `npm run lint` and `npm run build`. If the development server is already running when the catalog changes, run `npm run generate:story-images` or restart the server. Use the npm scripts rather than invoking Next.js directly.

The content validator checks required metadata, unique URL-safe slugs, file existence, nonempty story text and declared translation files and credits. It does not establish copyright permission, translation accuracy or image quality. Review these manually before publication.

## Verification

```sh
npm run validate:stories
npm run validate:i18n
npm run lint
npm audit --audit-level=high
npm run build
npm run start
```

GitHub Actions runs browser regression tests, axe accessibility checks and Lighthouse reports on pushes to and pull requests targeting `users-test`. CI uses placeholder Supabase configuration rather than production accounts. Real Google sign-in and authenticated functionality must also be checked on the preview.

## Dependency maintenance

Use Node.js 24 and `npm ci` for reproducible installations. Commit package.json and package-lock.json together when changing dependencies. Playwright, axe and Lighthouse are locked development dependencies; CI installs Chromium separately. GitHub Actions are pinned to full upstream release commit SHAs with version comments.

Dependabot is configured for weekly npm and GitHub Actions version updates targeting `users-test`, with limits of five and three open version-update pull requests respectively. GitHub reads the configuration from the default branch; verify activation after promotion to main. Security updates are separate and may target main. Do not automatically merge dependency updates.

For each update, review release notes, direct and transitive peer requirements, manifest and lockfile changes, and security advisories. Run a clean npm ci, the verification commands above, and review CI and the Vercel preview before approving production. Do not bypass peer conflicts with --force or --legacy-peer-deps. Review major upgrades separately. For action updates, verify the full SHA against the official upstream release.

ESLint 9.39.5 is temporarily retained despite being out of support: the ESLint 10.17.0 trial passed lint but npm ci reported incompatible peer requirements in eslint-plugin-import 2.32.0, eslint-plugin-jsx-a11y 6.10.2 and eslint-plugin-react 7.37.5. Revisit when the linting ecosystem declares support. Existing lint and Node module-type warnings remain separate maintenance tasks.

Review dependency proposals and security alerts weekly. Verify the first Dependabot update and pull-request CI after activation. A passing audit is not a guarantee of security.

## Deployment

Vercel builds the Next.js app. Configure the two public Supabase environment variables for the intended environment and allowlist its exact callback URL. Preview builds intentionally discourage indexing. Review successful CI and test the preview, including real sign-in and moderation, before approving a merge to `main`. Vercel automatically builds production from `main`. Cloudflare manages DNS and support email forwarding; routine deployments do not require DNS changes.

Legacy root HTML and duplicate assets have been removed. Next.js content belongs under `public/` and `app/`. Preserve legacy URL redirects and the public Google verification file. The `backup/pre-vercel-cutover` branch preserves the pre-migration website; use a previous successful Vercel deployment for application rollback. Database migrations require a separate rollback review. Keep encrypted database backups outside the repository and verify them before significant database changes.

## Database operations and recovery

### Routine schedule

- Weekly: create an encrypted database backup, verify the decrypted SQL checksums, download it to independent storage and compare the encrypted archive SHA-256. Review database advisors, dependency alerts and production logs.
- Before significant database changes: take an additional verified backup and review the migration and recovery plan.
- Monthly: review database size, table growth, query performance, scheduled jobs and backup retention. Aim to retain four weekly and three monthly encrypted copies, plus the pre-cutover archive while needed. Do not delete the last known recoverable copy.
- Quarterly: test recovery in a disposable isolated environment; never restore a test backup into production.

### Backup and recovery

The operator's local backup script is `$HOME/bin/backup-supabase.sh` in Codespaces, outside the repository. It uses Supabase CLI 3.6.0 and Docker, prompts for the connection URI and encryption passphrase, and exports roles, schema, data and migration history. The current CLI uses --remote for the dump target; check --help before changing versions. Review the supplemental SQL against the live auth.users profile-creation trigger and hourly rate-limit cleanup job before each backup. Do not store credentials in Git, command history or shared logs.

Backups include sensitive reader data. Keep plaintext directories private (0700), files private (0600), and encrypt archives with GPG AES256. Keep the passphrase separately in secure storage. Verify all six SQL files against SHA256SUMS after decryption, then compare the downloaded encrypted archive hash with the source. Remove only the corresponding temporary plaintext files after independent verification. Ordinary file deletion is not guaranteed secure erasure. Codespaces storage is not a durable independent backup location.

The December 13, 2026 weekly archive was encrypted, downloaded and checksum-verified by the operator. The reusable script passed syntax and permission checks; its first full execution is pending. The older pre-cutover plaintext directory still requires review and cleanup.

For a recovery drill, initialize an unlinked local Supabase environment outside the repository, match the production PostgreSQL major version (17), restrict network exposure and decrypt into a private temporary directory. Verify checksums, inspect the SQL and managed-schema compatibility, restore roles/schema/data and migration history with stop-on-error behavior, and reconcile supplemental trigger and cron definitions without duplicating existing objects. Validate record counts, constraints, sequences, RLS, grants, functions and authentication/moderation behavior before removing the disposable database, volumes and plaintext files. Consult the current Supabase backup/restore documentation for exact commands: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore. A complete isolated restoration has not yet been performed. Separate logical dumps are not a guaranteed single consistent snapshot; storage objects, OAuth configuration and hosted project settings require separate recovery planning.

### Security and performance

Review Supabase advisors and aggregate table statistics weekly. All eight application tables had RLS enabled on December 13, 2026. The six remaining advisor warning instances cover public/authenticated execution of story_stats, authenticated execution of is_admin and the two moderation RPCs, and disabled leaked-password protection. Privileged functions are intentional for current functionality; review authorization checks and grants before changing them. Verify password-provider settings before treating password protection as irrelevant. Do not dismiss new findings automatically.

The hourly cleanup-comment-rate-events job deletes private.comment_rate_events older than 24 hours. Check cron.job and cron.job_run_details for active scheduling and failures, and count expired events without exposing reader identifiers. The December 13 review found 19 successful recorded runs in the preceding 24 hours and zero expired events. Application tables occupied 384 KiB; no performance or health warnings were returned. Avoid manual vacuum or speculative index changes without evidence.

### Production monitoring and incident response

Review Vercel deployment readiness, production commit, domain assignments and recent runtime errors after each release and weekly. Log retention and coverage are limited; empty logs do not prove availability. Check the homepage, gallery, story reader, Google sign-in, reader actions and admin moderation on the actual production site. For incidents, record the affected deployment, symptoms and time; inspect logs without sharing personal data or secrets. Roll back the application to a known-good Vercel deployment when appropriate, but assess database compatibility separately. Never blindly restore production data over newer reader activity.

Review Search Console sitemap processing, indexing and crawl errors weekly. Preview noindex behavior is intentional. Production indexing is controlled by search engines and cannot be guaranteed. Continuous monitoring, first Dependabot job/PR verification, and the final live browser checks remain outstanding.

## Credits and contact

Stories and photographs are credited on each story page. Rights remain with their respective owners.

support@pictureonethousandwords.com
