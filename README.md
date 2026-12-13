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
- `tests/`: browser regression and accessibility tests.

## Publishing a story

1. Add the original UTF-8 text as `public/stories/<slug>.txt`, with blank lines between paragraphs.
2. Add the photograph under `public/images/`.
3. Append a catalog entry in `lib/stories.js` with file (slug), title, author, category, image, alt, credit and translations. Preserve existing slugs and ordering for old links.
4. Add the corresponding static photo import and mapping in `components/StoryReader.jsx`.
5. For a human translation, add `public/translations/<language>/<slug>.txt` with the translated title on the first line and story text below; register the translator in the catalog.
6. Update the browser regression fixture for the new catalog entry and count.
7. Validate, build and review the Vercel preview before publishing.

Word counts are calculated automatically. Photograph credits and permissions should be checked before publication.

## Verification

```sh
npm run validate:i18n
npm run lint
npm audit --audit-level=high
npm run build
npm run start
```

GitHub Actions runs browser regression tests, axe accessibility checks and Lighthouse reports on `users-test`. CI uses placeholder Supabase configuration rather than production accounts. Real Google sign-in and authenticated functionality must also be checked on the preview.

## Deployment

Vercel builds the Next.js app. Configure the two public Supabase environment variables for the intended environment and allowlist its exact callback URL. Preview builds intentionally discourage indexing. Review successful CI and test the preview, including real sign-in and moderation, before approving a merge to `main`. Vercel automatically builds production from `main`. Cloudflare manages DNS and support email forwarding; routine deployments do not require DNS changes.

Legacy root HTML and duplicate assets have been removed. Next.js content belongs under `public/` and `app/`. Preserve legacy URL redirects and the public Google verification file. The `backup/pre-vercel-cutover` branch preserves the pre-migration website; use a previous successful Vercel deployment for application rollback. Database migrations require a separate rollback review. Keep encrypted database backups outside the repository and verify them before significant database changes.

## Credits and contact

Stories and photographs are credited on each story page. Rights remain with their respective owners.

support@pictureonethousandwords.com
