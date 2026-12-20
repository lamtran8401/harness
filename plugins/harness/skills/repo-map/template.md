# Architecture

<One sentence: what the repo is, and its apps, such as "a NestJS API in `apps/api` and a Next.js web app in `apps/web`, in one pnpm workspace".> Keep this file current: a change that adds a module, a shared file or a package updates it in the same commit.

## Parts

<Where each kind of code lives, such as "each domain concept gets a module in `apps/api/src/<module>/`: module, controller, service, repository, entity, and request and response types in `dto/`".>

- A module reaches another only through its public entry, such as its exported service. Do not import the internals of another module.
- Imports between parts go one way, with no cycle: <the direction>. A route or a call that would turn it around lives in the part that owns the data, with a one-line comment that says why.

## Shared code

- <Where shared checks, helpers or base classes live, such as `apps/api/src/common/`.> Extract shared code at its second use, next to the code that uses it.
- A stored entity changes in one place. Do not copy its fields by hand to change one field.
- A type or a list of values that two apps use lives once, in <the shared package>. The first change that needs one creates it.

## Decisions

- <A decision with impact, with a link to its ADR in `docs/adr/`.>

## Commands

<Install, test, typecheck and lint commands of the repo.> The lint config sets a limit on the complexity of a function, such as 8, so that the lint and the verifier flag a long function.
