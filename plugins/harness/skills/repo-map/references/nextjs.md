# Next.js target architecture

Read on 2026-12-21. Next.js docs are at version 16 (upgrade guide updated 2026-12-15).

Pick the target inside the base choices that the repo already made: router, major version, styling, data layer. Keep route files thin, put business code in feature folders outside the route folder, and keep server-only code behind one data layer. A change of a base choice is a migration. The owner decides it. Never write it as a default.

## 1. Detect the base choices

| Choice | How to detect | Source |
|---|---|---|
| Router | `app/` or `src/app/` is the App Router. `pages/` or `src/pages/` is the Pages Router. Both can exist. | [project structure](https://nextjs.org/docs/app/getting-started/project-structure), 2026-07-21 |
| Both routers | A root `app` or `pages` folder hides `src/app` or `src/pages`. Check both places. | [src folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder), 2025-10-17 |
| `src/` dir | `src/app` or `src/pages` exists. Config files, `public/` and `.env.*` stay in the root. | same |
| Major version | `next` in `package.json`. `proxy.ts` means 16 or later. `middleware.ts` means 15 or earlier, or the edge runtime. | [upgrade to 16](https://nextjs.org/docs/app/guides/upgrading/version-16), 2026-12-15 |
| Config | `next.config.js`, `.mjs` or `.ts`. Look for `cacheComponents`, `reactCompiler`, `output: 'export'`, `rewrites`. | same |
| Styling | `tailwind.config.*` or `@import "tailwindcss"`: Tailwind. `*.module.css`: CSS Modules. `styled-components` or `@emotion/*` in `package.json`: CSS-in-JS. | synthesis |
| Data layer | `async` page components: Server Components fetch. `app/**/route.ts`: Route Handlers. `pages/api`: API Routes. `getServerSideProps`, `getStaticProps`: Pages data functions. `@tanstack/react-query`, `swr`, `@trpc/*` in `package.json`: client or RPC layer. `'use server'` files: Server Actions. | synthesis, from the docs in parts 2 and 3 |
| State | `zustand`, `redux`, `jotai` or React context in `package.json` or `providers.tsx`. | synthesis |
| Auth | `next-auth`, `better-auth`, `@clerk/*`, or a local `auth.ts`. `proxy.ts` or `middleware.ts` often holds a session check. | synthesis |
| Monorepo | `pnpm-workspace.yaml`, `turbo.json`, `nx.json`, or `workspaces` in the root `package.json`. A `packages/*` folder with types or a zod schema is a shared contracts package. | synthesis |

A version note: since Next.js 16, `params`, `searchParams`, `cookies()` and `headers()` are async only. Turbopack is the default bundler. `next lint` is removed.

## 2. App Router target

Use this part when the repo has `app/`. Keep the existing `src/` choice.

```text
src/
  app/                    routing only: page, layout, loading, error, route, actions
    (marketing)/          route group, not in the URL
    dashboard/
      page.tsx            thin: read params, call a feature, render
      _components/        optional private folder for UI of this route only
  features/<name>/        business code of one domain
    components/           UI of the feature (Server or Client)
    server/               server-only data access, with `import 'server-only'`
    actions.ts            'use server' actions, thin
    schemas.ts            input validation
    types.ts
  components/ui/          shared UI with no business rules
  lib/                    shared helpers, config, clients
  proxy.ts
```

- The frame of a screen sits in its feature folder: `return-form.types.ts`, `return-form.screen.tsx` and `return-form.spec.tsx`. `page.tsx` reads the route and renders the screen. Synthesis.
- Routes and layouts. Folders define URL segments. A route is public only when it has `page` or `route`. Other files in the folder are safe to colocate. Source: [project structure](https://nextjs.org/docs/app/getting-started/project-structure), Colocation.
- Private folders and groups. `_folder` opts a folder out of routing. `(group)` shapes layouts without changing the URL. Source: same, Private folders, Route groups.
- Next.js is unopinionated about where project files live. The docs name three strategies: files outside `app`, files in top-level folders inside `app`, and files split by feature or route. Source: same, Examples.
- Synthesis: use "split by feature" with feature folders outside `app/`, as a default for repos with more than a few routes. A repo that already colocates in `app/` keeps colocation. Match the style that the repo already shows.
- Server and Client Components. Layouts and pages are Server Components by default. Add `'use client'` only to the file that needs state, effects, event handlers or browser APIs. Push the boundary down to small leaf components. Source: [server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components), 2026-11-25.
- Providers (context) are Client Components that take `children`. Render them as deep as possible. Source: same, Context providers.
- Data fetching. Fetch in Server Components, directly from the source (ORM, database or `fetch`). Do not call your own Route Handler from a Server Component. Source: [fetching data](https://nextjs.org/docs/app/getting-started/fetching-data), 2026-09-01; [backend for frontend](https://nextjs.org/docs/app/guides/backend-for-frontend), Caveats, 2026-12-04.
- Client-side fetching uses `use()` with a promise from a Server Component, or SWR or React Query. Use it for client-only state or polling. Source: same.
- Data access layer (DAL). For a new project the docs recommend one server-only layer that checks authorization and returns minimal DTOs. For an existing large app with a separate backend, call its HTTP API. Do not mix the approaches. Source: [data security](https://nextjs.org/docs/app/guides/data-security), 2026-11-11.
- Only the DAL reads `process.env` secrets. Source: same, Data Access Layer.
- Server Actions. Put them in a `'use server'` file. Keep them thin and call the DAL. Each action must check authentication and authorization again, because a direct POST can reach it. Return only what the UI needs. Source: data security, Mutating Data; [mutating data](https://nextjs.org/docs/app/getting-started/mutating-data), 2026-10-14.
- Use Server Actions for mutations only. They run one at a time, so they are wrong for fetching. Source: backend for frontend, Caveats.
- Route Handlers (`route.ts`) are public endpoints for webhooks, callbacks, files and a BFF. They need their own auth checks. Source: backend for frontend, Public Endpoints.
- Caching. In 16, `revalidateTag` needs a second argument, and `updateTag` is for read-your-writes in Server Actions. `cacheComponents` is opt-in. Do not enable it only to finish an upgrade. Source: upgrade to 16, Caching APIs and checklist.
- Server and client boundary. `import 'server-only'` in server modules gives a build error when a Client Component imports them. Optional `client-only` does the same for browser code. Source: server and client components, Preventing environment poisoning.
- Dependency direction (synthesis, from [bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)): `app` imports `features`, and both import `components`, `lib` and `types`. A feature does not import another feature. `app` composes features. The same guide enforces this with `import/no-restricted-paths` in ESLint. Its Next.js app uses `src/app`, `features`, `components`, `lib`, `hooks`, `testing`, `types`, `utils`.
- Testing. The docs name Vitest and Jest for units, Playwright and Cypress for end-to-end. Use end-to-end tests for `async` Server Components. Source: [testing](https://nextjs.org/docs/app/guides/testing), 2026-02-03. Synthesis: put unit tests next to the file (`x.test.ts`) and end-to-end tests in a top-level `e2e/` or `tests/` folder.

## 3. Pages Router target

Use this part when the repo has `pages/` and no plan to migrate. Pages Router is still documented. API Routes remain supported. Source: [API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes), 2026-12-03.

```text
src/
  pages/                  routing only
    _app.tsx              providers, per-page layout hook
    index.tsx             thin: data function + render
    posts/[id].tsx
    api/                  API Routes: thin handlers
  features/<name>/
    components/
    server/               server-only code, for data functions and api/ (synthesis)
    api.ts                client calls to the API
    schemas.ts
    types.ts
  components/ui/          shared UI
  lib/
```

- Every file in `pages/` is a route (or an API endpoint under `pages/api`). Do not colocate helpers or components there. Keep them in `features/`, `components/` and `lib/`. Source: [pages and layouts](https://nextjs.org/docs/pages/building-your-application/routing/pages-and-layouts), 2025-04-15; the `pageExtensions` option can relax this (see Not checked). Synthesis.
- Data functions: `getServerSideProps` for request-time or personal data, `getStaticProps` (with ISR `revalidate`) for cached data. Both only export from a page. Source: [data fetching](https://nextjs.org/docs/pages/building-your-application/data-fetching), 2026-03-03; [getServerSideProps](https://nextjs.org/docs/pages/building-your-application/data-fetching/get-server-side-props), 2026-03-03.
- Inside `getServerSideProps`, call the CMS, database or third-party API directly. Do not call your own API Route. Source: same, Behavior.
- Props are visible in the page HTML. Pass no secrets. Source: same.
- Layouts. One layout: wrap in `_app.tsx`. Several layouts: use the `getLayout` page property. A layout file cannot use `getStaticProps` or `getServerSideProps`. Use SWR there. Source: pages and layouts.
- Client fetching uses SWR or React Query. Source: data fetching, Client-side Fetching.
- API Routes are for a public API. They are same-origin by default, they need runtime validation of `req.body`, and they do not work with static export. Source: API routes, Good to know.
- Synthesis: a page file holds the data function, a type for props, and the render call. The logic goes to `features/<name>/server/`. The page then stays under about 50 lines.
- Dependency direction and testing: same as part 2. Page components also run in the browser. Import server modules only inside data functions and `pages/api`. Next.js removes that code from the client bundle. Source: getServerSideProps page, Good to know (next-code-elimination).
- A repo can hold both routers while it migrates. Navigation between them is a hard navigation. Source: [App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration), 2026-10-20. Do not set this up unless the owner asks.

## 4. Variants that change the target

- Shared contracts package (monorepo with a backend such as NestJS). Put request and response types, and zod or similar schemas, in `packages/contracts`. The Next.js app imports them. It never imports backend code. A Server Component or the DAL calls the backend over HTTP. Source for the HTTP-API option: data security, External HTTP APIs. The package layout is synthesis. Not checked against a source.
- With a separate backend, Next.js code does not hold business rules. `features/<name>/server/` becomes a thin client of the backend API. Server Actions or Route Handlers only proxy and validate. Source: backend for frontend, Proxying to a backend.
- Large app. Keep feature folders. Add the ESLint rule that blocks an import of one feature in another, and of `app` in a feature. Source: bulletproof-react project structure.
- tRPC or React Query as the data layer. Keep the repo's choice. Put routers or query hooks in `features/<name>/api`. Not checked against the tRPC docs.
- Styling. Tailwind: keep `content` paths in line with `src/`, including `features/`. CSS Modules: colocate `*.module.css` with the component. CSS-in-JS: in the App Router, such libraries work only in Client Components. Source for the Tailwind path rule: src folder; the other two notes are synthesis. Not checked against the CSS-in-JS guide.
- `output: 'export'` (static export). No API Routes, and only `GET` Route Handlers with `force-static`. Source: API routes; backend for frontend, export mode.

## 5. Rules that an agent tends to break

| Do | Do not | Why |
|---|---|---|
| Keep `page.tsx` thin: read params, call a feature, render. | Put business logic, queries or validation in a page file. | A page is a route entry. Logic there cannot be reused or tested alone. (synthesis) |
| Put `import 'server-only'` in DAL and server modules. | Import a server module, a database client or a secret from a Client Component. | The build fails with the marker. Without it, code can leak into the client bundle. |
| Add `'use client'` to small leaf components. | Mark a whole layout or page as `'use client'`. | Every import of a client file goes to the browser bundle. |
| Pass Client Components only the fields they use. | Pass a whole database record as a prop. | Props are serialized into the HTML and the RSC payload. |
| Fetch in the Server Component that needs the data, with `React.cache` or memoized `fetch`. | Fetch the same data in many client components with `useEffect`. | It causes waterfalls and duplicate requests. |
| Check auth and ownership inside each Server Action and Route Handler. | Trust a page-level check or `proxy.ts` alone. | Actions and handlers are reachable by direct request. |
| Validate input (form data, params, `searchParams`, `req.body`). | Trust client input. | The client can change any value. |
| Read data in Server Components. Use actions for mutations. | Fetch with Server Actions, or call your own Route Handler from a Server Component. | Actions run one at a time. A call to your own Route Handler adds a network hop on the server (synthesis). |
| Keep one data approach (DAL, or HTTP API, or component-level). | Mix them in one repo. | The docs say to choose one, so reviewers know what to expect. |
| Import from a feature's own files, directly. | Import one feature in another, or `app/` in a feature. | It makes cycles and blocks feature reuse. (synthesis) |
| Use `await params` and `await cookies()` in 16. | Use synchronous access. | Removed in 16. |
| Read env secrets only in the DAL. Use `NEXT_PUBLIC_` only for public values. | Read `process.env` in UI code. | Only `NEXT_PUBLIC_` values reach the client. |
| Keep to the router of the repo. | Add `app/` files to a Pages Router repo, or `getServerSideProps` to an App Router repo. | A router change is a migration. |

## 6. "Gaps to target" for an existing repo

List only differences inside the base choices. For each gap, give the file, the rule from part 5, and an effort tag (S, M, L).

- Business logic, queries or validation in page, layout or `route.ts` files.
- Components or helpers in `pages/` or in a route folder that mix with route files.
- Client Components that import server modules, or no `server-only` marker on server modules.
- `'use client'` on a page or layout, or large client trees.
- Direct database or `process.env` use outside one data layer.
- Server Actions with no auth or ownership check, or that return whole records.
- Own API called from Server Components, or fetches in `useEffect` that a Server Component could do.
- Cross-feature imports, and no lint rule that blocks them.
- Types duplicated between the frontend and the backend, when a contracts package exists or is planned.
- Missing tests for features, or no end-to-end test for `async` Server Components.
- Old API names for the version, for example `middleware.ts` on 16 for a Node.js runtime, or sync `params`. Keep `middleware.ts` when it runs on the edge runtime.

List a router, version, styling or data-layer change as "Migration option, owner decides", outside the gaps list.

## Not checked

- React docs (react.dev) were not opened. The `server-only`, `use` and `cache` claims come from the Next.js docs.
- The `pageExtensions` option for colocating files in `pages/` was not read. It is only a hint from the API routes page.
- Whether `server-only` works in the Pages Router was not checked. The docs read describe it for the App Router.
- The tRPC, React Query and CSS-in-JS guides, and the shared contracts package layout, were not checked against a source.
- No Vercel example repo was read at file level. Only the bulletproof-react guide and its `apps/nextjs-app/src` folder list were read.
- Claims marked "synthesis" are conclusions with no single source. Detection of styling, state, auth and monorepo rests on common file names, with no source.
- Pages Router docs have older "last updated" dates (2024-11 to 2026-03) than App Router docs. A newer change can exist.
- Page fetches ran through a summarizer for the first two bulletproof-react and GitHub API calls. Next.js pages were returned as full text.
