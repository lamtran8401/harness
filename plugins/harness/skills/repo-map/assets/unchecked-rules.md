---
paths:
  - "**/*.{ts,tsx}"
---

# Rules that no check of this repo holds yet

Hold each line yourself. When its check is on, delete the line, but keep a line marked "part": its check sees only the common form.

- Keep a comment to two lines or fewer. (check: `short-comment`)
- Never catch an error only to log it. (part: `noCatchThatOnlyLogs`)
- Handle each reason of a rejection and each state of a union at the place that reads it. (check: `switch-exhaustiveness-check`)
- For each id from the client, check in the flow that this caller can use it. A role check alone is not enough. (check: the type of the caller id)
- From outside a class that has methods, never change its data, and never copy it with a spread. (part: `no-write-from-outside`)
- Copy the fields that a user can edit one by one. Never spread a request body into an entity. (check: `no-spread-of-request`)
- Return only the fields that the caller can see. Never return a raw entity. (part: `no-entity-in-answer`)

NestJS only:

- Validate each field of a request with the validation library of the repo. (check: `all-properties-are-whitelisted`)
- Write a DTO that `class-validator` reads as a class, never as an interface. (check: `dtoIsClass`)
- Never use `import type` for the DTO of a handler parameter or for an entity, because Nest reads them at run time. (check: `noTypeImportOfDto`)
- Take a request body, a Kafka message and a gRPC request as a DTO. (check: `requestIsDto`)
