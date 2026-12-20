---
paths:
  - "**/*.{module,controller,service,resolver,entity,dto,guard,pipe,interceptor}.ts"
  - "**/nest-cli.json"
---
# NestJS

These rules hold for the NestJS code that a change adds or edits. They add to the rules `code-style` and `security`.

- Validate each field of a request: with the validation library of the repo, such as `class-validator` or a Standard Schema library, else with shared checks in one file, such as `src/common/validation.ts`. Ask the owner before you add a library.
- A DTO that `class-validator` reads is a class, never an interface.
- A constructor that NestJS injects and the decorated parameters of a handler are exempt from the limit of 3 parameters.
- Never use `import type` for the DTO of a handler parameter or for an entity. Nest reads them at run time.
- In TypeORM, `create` makes an object and does not write it. A function that writes uses `save`, unless its contract or its area already uses `create…` for a write.
- Never pass a request object into a TypeORM `where`. Check that each filter value is a scalar of the expected type.
- Validate a Kafka message and a gRPC request with a DTO.
- Never write a request body into an entity with spread or `Object.assign`. Copy the fields that the user can edit, one by one.
