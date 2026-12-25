# NestJS target architecture

Default target: a modular monolith. Each business capability is one feature module. A module exports a small public surface. Dependencies between modules go one way. Keep the base choices of the repo (Nest major version, ORM, transport, mono or multi repo), and fit the target inside them. A change of a base choice is a migration, and the owner decides it.

Facts below come from pages that were fetched on 2026-12-21. Where a fact is our own conclusion, it is marked "synthesis".

## 1. Detect the base choices

Read these files first. Do not guess from folder names.

| Choice | Where to read it | Signal |
|---|---|---|
| Nest major version | `package.json`: `@nestjs/core`, `@nestjs/common` | Major of the range. Use the docs of that major. |
| Standard or monorepo mode | `nest-cli.json` | Monorepo mode has `"monorepo": true`, a `projects` map and a `root` key. Standard mode has only `sourceRoot`. |
| Apps and libs of Nest monorepo | `nest-cli.json` `projects`; folder `apps/`; library has no `main.ts` | Source: docs.nestjs.com/cli/monorepo. |
| pnpm workspace | `pnpm-workspace.yaml` `packages` list; `workspace:` in dependencies | Source: pnpm.io/workspaces. |
| Nx workspace | `nx.json`, `project.json`, `@nx/nest` in `package.json` | Not checked against Nx docs (page was empty). |
| TypeORM | `@nestjs/typeorm`, `typeorm`; `TypeOrmModule.forRoot`; `*.entity.ts` | Entities use decorators. |
| Prisma | `prisma`, `@prisma/client`; `prisma/schema.prisma`; a `PrismaService` | Nest has no Prisma package. A provider wraps the client. |
| Drizzle | `drizzle-orm`, `drizzle-kit`; `drizzle.config.ts` | The config names `schema` and `out`. |
| MikroORM | `@mikro-orm/nestjs`; `MikroOrmModule.forRoot` | Repositories come from `forFeature`. |
| Sequelize | `@nestjs/sequelize` | Supported by the Nest team. |
| CQRS | `@nestjs/cqrs`; `CqrsModule`; `@CommandHandler`, `@QueryHandler`, `@EventsHandler` | Source: docs.nestjs.com/recipes/cqrs. |
| Microservice transport | `@nestjs/microservices`; `createMicroservice` or `connectMicroservice`; `@MessagePattern`, `@EventPattern`, `@GrpcMethod`; `*.proto` | The transport is in the `transport` option: TCP, NATS, Redis, MQTT, RabbitMQ, Kafka or gRPC. |
| HTTP adapter | `@nestjs/platform-express` or `@nestjs/platform-fastify` | Keep it. |
| Validation | `class-validator` with `ValidationPipe`, or a schema lib (Zod, Valibot) | Read `main.ts` for global pipes. |
| Config | `@nestjs/config`; `ConfigModule.forRoot`; `registerAs` | Look for `validationSchema` or `validate`. |

Sources: docs.nestjs.com/cli/monorepo, docs.nestjs.com/techniques/database, docs.nestjs.com/recipes/prisma, docs.nestjs.com/microservices/basics, orm.drizzle.team/docs/get-started/postgresql-new, mikro-orm.io/docs/usage-with-nestjs.

Synthesis: a repo can have more than one transport or ORM. Report each one that the code uses, and name the main one.

## 2. Default target for a typical API

Principles:

- One feature module for each business capability: `orders`, `users`, `billing`. A feature module "organizes the code for a specific feature, which keeps boundaries clear" (docs.nestjs.com/modules).
- A module owns its controller, service, data access, DTOs and entities.
- `exports` is the public surface. It lists "the subset of providers ... that should be available to other modules" (docs.nestjs.com/modules). Export only what other modules need.
- Dependencies go one way. If `orders` imports `users`, then `users` must not import `orders`. Nest says that circular dependencies "are a bad practice in general" and advises a restructure (docs.nestjs.com/fundamentals/circular-dependency).
- Synthesis: draw the module graph as a directed acyclic graph. Break a cycle with an event, or move shared code into a lower module.
- Fowler: start as a monolith with good modularity, and learn the boundaries before you split services ("Monolith First", 2015-06-03, martinfowler.com/bliki/MonolithFirst.html).

Folder tree (synthesis, built on the Nest docs and the CLI output):

```
src/
  main.ts                  bootstrap: global pipe, filter, prefix
  app.module.ts            imports feature modules and core modules
  config/                  registerAs namespaces, env schema
  common/                  cross-cutting code with no business rule
    filters/ guards/ interceptors/ pipes/ decorators/
  database/                ORM module, migrations (ORM-specific)
  orders/                  one feature module
    orders.module.ts
    orders.controller.ts
    orders.service.ts
    orders.repository.ts   only when the ORM or the size needs it
    dto/                   create-order.dto.ts, order-response.dto.ts
    entities/              order.entity.ts
    orders.service.spec.ts unit test next to the code
  users/ ...
test/
  orders.e2e-spec.ts       end-to-end tests
```

The frame of a change sits in the folder of its module, next to the code that it frames: `return-order.types.ts`, `return-order.flow.ts` and `return-order.spec.ts`. The flow class is a provider. It holds the steps, and the service of an older module can call it. A rule about one entity is a method of that entity. A rule about several entities is a pure function in a file of its own, such as `refund.ts`. Neither calls Nest or a repository (synthesis).

Cross-cutting code:

- `common/` holds filters, guards, interceptors, pipes and decorators that have no business rule. It must not import a feature module.
- Config uses `@nestjs/config`. Set `isGlobal: true` once in `AppModule`. Group settings with `registerAs('database', ...)`, and inject them with `ConfigType<typeof databaseConfig>` for types (docs.nestjs.com/techniques/configuration).
- Validate the environment at start. The docs say that if the `validate` function throws, "the application doesn't bootstrap". For new projects the docs recommend a Standard Schema library such as Zod.
- Use `@Global()` only for config or a core module, and register it once. The modules page warns against overuse.
- A module folder has one `index.ts`, which exports only what other modules use. Files inside the folder import each other directly, never through that `index.ts`, because the Nest docs name such an import as a cause of cycles (docs.nestjs.com/fundamentals/circular-dependency).

Validation:

- Default: DTO classes with `class-validator` and a global `ValidationPipe` with `whitelist: true` and `transform: true`. Add `forbidNonWhitelisted: true` to reject unknown fields (docs.nestjs.com/techniques/validation).
- Keep the existing choice. If the repo uses a schema lib, keep it. Do not mix two styles in one module (synthesis).

Error handling:

- A business rejection is a return value. The flow returns it, and the controller maps it to a status with an `HttpException` subclass, such as `ConflictException` (synthesis, from the rule `code.md`).
- Throw when something is broken. An unknown error becomes a `500` with "Internal server error" (docs.nestjs.com/exception-filters).
- Use a filter for a broken thing that needs its own status or log. A filter registered with `APP_FILTER` can use dependency injection (same page).
- When an existing repo throws domain errors in its services, keep that convention.
- Synthesis: for a custom filter, extend `BaseExceptionFilter` and delegate the cases that you do not handle.

Testing layout:

- Unit tests sit next to the class, with a `.spec.ts` suffix. End-to-end tests sit in `test/`, with an `.e2e-spec.ts` suffix (docs.nestjs.com/fundamentals/testing).
- Use `Test.createTestingModule` and `overrideProvider` to replace a database or a remote client.

## 3. Variants

### TypeORM

- Entities sit in the feature module, in `entities/*.entity.ts`. Register them with `TypeOrmModule.forFeature([Order])` in that module, and set `autoLoadEntities: true` in `forRoot`. An entity that is only a relation target must also be in a `forFeature` list (docs.nestjs.com/data/typeorm).
- The entity class is the model, so its methods hold the rules about its own data. TypeORM makes the object by itself when it loads a row, so a constructor takes no required argument. Make a new one with a static method, such as `Order.create(customer, lines)` (synthesis).
- A service can inject `Repository<Order>` with `@InjectRepository`. This is the repository pattern of TypeORM. A second wrapper class is needed only for a complex query (synthesis).
- Do not use `synchronize: true` in production. Use migrations. Migration classes are outside Nest dependency injection (same page).
- To share a repository with another module, re-export `TypeOrmModule` (same page). Synthesis: prefer to export the service instead.

### Prisma

- One `schema.prisma` in `prisma/`. One `PrismaModule` exports one `PrismaService` that extends `PrismaClient` (docs.nestjs.com/recipes/prisma, Prisma ORM 7 chapter). Pin `prisma` and `@prisma/client` to the same major.
- Prisma has one schema file for the whole database, so models are not in feature folders. Feature services inject `PrismaService` and use only their own models (synthesis).
- A row of Prisma is plain data. When an entity has a rule, the place that loads the row makes the model from it, and the place that saves gives the fields back (synthesis).
- Prisma Client is already a data-access layer. Add a repository class only when a query is reused or complex (synthesis).
- The generated client path comes from the `output` field. Run `prisma generate` after a schema change.

### Drizzle

- `drizzle.config.ts` in the root names `schema` and `out`. The docs example puts the schema at `src/db/schema.ts` and migrations in `./drizzle`.
- Nest has no Drizzle package. Wrap the `db` object in a provider with an injection token (synthesis).
- Table files can sit per feature (`orders/orders.schema.ts`) and be collected by `schema` globs. Keep the existing layout (synthesis).
- Use `drizzle-kit generate` and `migrate` for production. `push` suits local work (same source).

### MikroORM

- `@mikro-orm/nestjs`: `MikroOrmModule.forRoot` once, `forFeature([Order])` in each feature module. Do not register base entities with `forFeature`. `@InjectRepository(Order)` gives an `EntityRepository` (mikro-orm.io/docs/usage-with-nestjs).
- `EntityManager` and `MikroORM` are available without a module import. Synthesis: still inject them in a repository or service, never in a controller.

### CQRS (`@nestjs/cqrs`)

- Use it when the repo already has it. Commands change state and are task-based. Queries read data. Events announce a change (docs.nestjs.com/recipes/cqrs).
- The docs set no folder layout. Synthesis: inside the feature module, use `commands/`, `queries/`, `events/`, each with `*.command.ts` and `*.handler.ts` pairs. Register handlers as providers.
- Controllers call `CommandBus` and `QueryBus`, not services. Sagas run in memory, so they do not survive a restart.
- Do not add CQRS to a plain CRUD module that has none.

### Microservices and transports

- A Nest microservice is an app with a non-HTTP transport. `@MessagePattern` is request and reply. `@EventPattern` is fire and forget (docs.nestjs.com/microservices/basics).
- Keep the transport (Kafka, gRPC, NATS and others). Controllers of the transport are thin. They call the same services as HTTP controllers.
- gRPC: keep `.proto` files in one place, for example `proto/` or a shared package. Copy them into `dist` with the `assets` option in `nest-cli.json` (docs.nestjs.com/microservices/grpc).
- Synthesis: keep message names and payload types in a shared contract package. Do not copy them between services.

### Nest monorepo and pnpm or Nx workspace

- Nest monorepo mode: `apps/` holds runnable apps. A library has no `main.ts` and is shared by apps (docs.nestjs.com/cli/monorepo).
- pnpm workspace: list packages in `pnpm-workspace.yaml`. Use `workspace:` versions so that only a local package resolves (pnpm.io/workspaces).
- Synthesis: for a frontend, share contracts (DTO types, schemas, API types) in a package such as `packages/contracts`. The package has no Nest import. The API and the frontend both depend on it. The package depends on neither.
- Synthesis: a shared lib holds code with no business owner (contracts, config helpers, logging). Do not move a feature module into a lib for reuse only.
- Nx rules (tags and boundary lint) were not checked.

### Ports and adapters

- Cockburn (2005-09-04): the aim is to let an application be driven by users, programs, tests or scripts, and to keep logic apart from interfaces and databases (alistair.cockburn.us/hexagonal-architecture/).
- Synthesis, when it pays off: at an external seam that is replaced, faked or likely to change. Examples: a payment provider, an email service, a message broker, a remote API. Define an abstract class or an injection token in the module, and bind one adapter class.
- Synthesis, when it does not pay off: do not wrap the ORM of a CRUD module in a port. The ORM is already a seam, and `overrideProvider` can fake it in tests.
- An entity with methods needs no domain layer. Do not start aggregates, value objects and domain events unless the repo has them, or the domain rules are complex.

## 4. Rules that an agent tends to break

| Do | Do not | Reason |
|---|---|---|
| Add a feature as a new module under `src/<feature>/`. | Add its files to `app.module.ts` or to another module. | One owner for each capability. |
| Export a service for other modules. | Import a repository or entity of another module. | Keeps the public surface small. |
| Keep module imports acyclic. | Use `forwardRef` to hide a cycle. | The docs call cycles a bad practice and say the instantiation order is indeterminate. |
| Put a rule about one entity in its class, and the steps of a flow in the flow or the service. | Put business logic in controllers or in `common/`, or set the fields of an entity from a service. | One place holds the rule, and each caller gets it. |
| Use DTO classes and the global `ValidationPipe`. | Trust `req.body` as an unchecked object. | Unknown fields are stripped or rejected. |
| Read config through `ConfigService` or a `registerAs` namespace. | Read `process.env` in a service. | One validated, typed source. |
| Use migrations in production. | Use `synchronize: true`. | The docs warn of data loss. |
| Return response DTOs. | Return an entity with internal fields. | Avoids a data leak and a schema lock. |
| Return a business rejection, and map it in the controller. Throw when something is broken. | Catch an error and return `null` or log only. | A swallowed error hides a defect. |
| Write the unit test next to the file, the e2e test in `test/`. | Create a new test layout. | Matches the Nest docs and the CLI. |
| Keep the repo's ORM, transport, package manager and Nest version. | Swap one because the target looks better. | That is a migration. The owner decides. |
| Add a port only at a real seam. | Add an interface for each class. | An interface with one user adds code and no value (synthesis). |

## 5. "Gaps to target" for an existing repo

List only gaps that are true in the code. Give the path for each. Order them by risk.

- Module cycles (`forwardRef`, circular imports). List each pair.
- Feature code that sits outside a module, or a module that imports the internals of another module.
- A module with no explicit `exports`, or one that exports all of its providers.
- Business logic in controllers. Database calls in controllers.
- No global `ValidationPipe`, or controllers that take untyped bodies.
- No env validation at start. Direct `process.env` reads outside `config/`.
- `synchronize: true` outside local work. No migration folder.
- Entities returned directly from controllers.
- Unit tests missing for services, or e2e tests outside `test/`.
- Shared code in `common/` that has a business rule. Contracts copied between the API and the frontend.
- A `@Global()` module that is not config or core.

Synthesis: for each gap, give the target, and the path. Do not list a variant choice (for example "no CQRS", or "no repository class") as a gap.

## Not checked

- Nx docs (pages returned empty): the Nx detection signals and the boundary rules are from general knowledge and are not verified.
- Kafka docs of Nest were not opened. Only the basics and gRPC pages were read.
- Pages were read through a summarizing fetch tool. Lines in quotation marks are from its output, and were not checked against the raw page.
- The Prisma, TypeORM, Drizzle and MikroORM claims each rest on one page. The Sequelize claim rests on one page.
- No reference repo code was read. The folder tree is a synthesis from the docs and the Nest CLI layout.
- Books and talks on DDD and modular monoliths were not read. Only the Fowler and Cockburn articles were fetched.
- The docs page for modules shows a "See Version 11" link. Which major the docs describe was not confirmed.
