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

## Credits and contact

Stories and photographs are credited on each story page. Rights remain with their respective owners.

support@pictureonethousandwords.com
