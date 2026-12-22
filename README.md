# Juan Oclock portfolio

The home page and the CalorieCue and Taqvo case studies use Vite, Three.js and TypeScript. Next.js serves those pages as static HTML, with the One Juan pages and the contact API in the same deployment.

## Local development

```sh
npm ci
npm run dev
```

For a production preview:

```sh
npm run build
npm run start -- --hostname 127.0.0.1 --port 4173
```

Do not run a development server and a production build concurrently in the same checkout; both use `.next`.

## Editing

- Edit the home page in `portfolio/index.html` and the case studies in `portfolio/projects/`.
- Shared navigation, logo, character, phone demos and styles live in `portfolio/src/`. Images and video live in `public/images/`.
- Run `npm run dev:portfolio` for Vite hot reload alongside the development server. Run `npm run build:portfolio` to refresh the HTML and hashed assets served by Next.js. The standard build does this automatically.
- The route handlers for `/`, `/projects/caloriecue` and `/projects/taqvo` pre-render the built HTML using `src/lib/portfolio.ts`. Use document links to these routes from One Juan.
- The One Juan product, privacy and terms pages live in `src/app/one-juan/`.

## Checks

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Production deploys from `main` in `Juan-Oclock/juan-oclock` to the existing Vercel project `juan-oclock`.

## Contact

The contact form uses the existing server-only Resend route at `/api/contact`. It validates submissions, preserves the draft on failure and limits repeated submissions. See [contact email setup](docs/contact-email-setup.md) for environment configuration. The public pages do not include a recipient address.
