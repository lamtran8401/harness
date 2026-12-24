---
paths:
  - "**/*.{module,controller,service,resolver,repository,entity,dto,guard,pipe,interceptor}.ts"
  - "**/nest-cli.json"
---
# NestJS

- In TypeORM, `create` makes an object and does not write it. A function that writes uses `save`, unless its contract or its area already uses `create…` for a write.
- When the repo has no validation library, use shared checks in one file, such as `src/common/validation.ts`. Ask the owner before you add a library.
