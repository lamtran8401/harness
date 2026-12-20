---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs}"
  - "**/Dockerfile*"
  - "**/k8s*/**"
---
# Security

These rules come from the OWASP Top 10 (2025), the OWASP API Security Top 10 (2023) and the CWE Top 25 (2025). Each rule holds for the code that a change adds or edits. `~/.claude/harness/docs/review.md` gives the tag of a break. The ids and the sources are in `~/.claude/harness/docs/secure-coding-sources.md`.

## Queries and input

- Never put a value into SQL with string concatenation or a template literal. Pass it as a parameter: `where: { id }`, `:id` or `$1`.
- Map a sort column or a sort direction from the client to a fixed list in code.
- Never pass a request object into the filter of a query. Check that each filter value is a scalar of the expected type.
- Give each field of a request a validator or a schema.
- Treat a queue message, an RPC request and the response of another service as untrusted. Validate each one with a schema.
- The response of an API of the same repo, typed by a shared contract package, is not the response of another service. Its cast needs only the reason comment of the rule `code-style`, and a cast with no reason is a nit.
- Cap each page size and list size with a limit that has a source. When a field has no source for a limit, record a finding. Never invent a limit.
- Never pass input to `eval`, `new Function`, `child_process` or `new RegExp`.

## Access

- A record can belong to a user, an organization or another owner. For each id of such a record from the client, check in the service that the caller can use it. A role guard alone is not enough.
- Authorize each new endpoint, resolver and field resolver that returns data of an owner.
- Never write a request body into an entity with spread or `Object.assign`. Copy the fields that the user can edit, one by one.
- The server sets generated ids, the owner, the status and the audit columns. A client value never sets them. A business key that the client sends, such as a document number, is input.
- Return only the fields that the caller can see. Never return a raw entity. Map the response of another service to those fields.
- Treat a user id or a role in a message or a header as a claim. Accept it only from an authenticated caller, in a verified token.

## Output

- Never pass a value from data to `dangerouslySetInnerHTML`. When the page needs HTML from data, ask the owner.
- Before a URL from data goes into `href` or `src`, check that it starts with `https:` or `http:`.
- Never send an outbound call to a URL or a host that comes from input.
- Never send a stack trace, SQL text, an internal host name or the message of a library to the client.

## Secrets, logs and failures

- Never put a secret in code, a test file, a Dockerfile, a manifest or a `NEXT_PUBLIC_` variable.
- Never log a password, a token, an `Authorization` header, a connection string, a full request body or personal data.
- Put a user value in a field of the log entry, never in its message text.
- Never fail open. A `catch` around an authorization or a validation step denies, and never returns a default.
- Use `crypto.randomUUID()` or `crypto.randomInt()` for a token, a secret code or an id that nobody must guess. Never use `Math.random()` for them.
- Never merge input into an object by the keys of the input. Use a `Map`, or reject `__proto__`, `constructor` and `prototype`.
- Never build a file path or a storage key from input without a fixed list of allowed values.

## Tools and review

A linter catches few of these rules, and `npm audit` finds only versions with a known advisory. So a review checks these rules on the diff. The built-in `/security-review` is a deeper pass of a whole branch, and only the owner starts it.
