# Secure-coding rules for review: research

Scope: TypeScript on NestJS (TypeORM and PostgreSQL, gRPC, Kafka, Redis, BullMQ, REST and GraphQL BFFs), Next.js and React, on Google Cloud and Kubernetes.
Read on 2026-12-10. Each source page was fetched live. The fetch tool returns a summary of each page, so the wording below is a paraphrase unless it is in quotes.
A row or a part marked "synthesis" is my own conclusion from the sources, not a sentence of a source.

## 1. The reference lists

### OWASP Top 10:2025

Edition: 2025. URL: https://top10.owasp.org/2025/ (`https://owasp.org/Top10/` redirects there).
The page calls it "the OWASP Top 10:2025 Release". The page does not state a release date.

| Rank | Id | Name |
|---|---|---|
| 1 | A01:2025 | Broken Access Control |
| 2 | A02:2025 | Security Misconfiguration |
| 3 | A03:2025 | Software Supply Chain Failures |
| 4 | A04:2025 | Cryptographic Failures |
| 5 | A05:2025 | Injection |
| 6 | A06:2025 | Insecure Design |
| 7 | A07:2025 | Authentication Failures |
| 8 | A08:2025 | Software or Data Integrity Failures |
| 9 | A09:2025 | Security Logging and Alerting Failures |
| 10 | A10:2025 | Mishandling of Exceptional Conditions |

Changes from 2021 that matter for the rule table:

- SSRF (CWE-918) is now part of A01. The 2021 A10 SSRF category is gone.
- A03 replaces "Vulnerable and Outdated Components". It maps CWE-1104, CWE-1357 and CWE-1395.
- A05 Injection includes XSS (CWE-79, CWE-80, CWE-83, CWE-86).
- A08 includes CWE-502 (deserialization) and CWE-915 (mass assignment). It does not map CWE-1321 (prototype pollution).
- A09 includes CWE-117 (log injection) and CWE-532 (sensitive data in a log).
- A10 is new. It maps CWE-209 (error message with sensitive data), CWE-636 (failing open), CWE-754 and CWE-755.
- A07 includes CWE-798 (hard-coded credentials) and CWE-306. A04 includes CWE-330 and CWE-338 (weak randomness).

### CWE Top 25 Most Dangerous Software Weaknesses

Edition: 2025. URL: https://cwe.mitre.org/top25/archive/2025/2025_cwe_top25.html
The landing page `https://cwe.mitre.org/top25/` names 2025 as the latest. The 2026 archive URL returned HTTP 404 on 2026-12-10. The 2025 page shows "Page Last Updated: December 15, 2025".

| Rank | Id | Name |
|---|---|---|
| 1 | CWE-79 | Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting') |
| 2 | CWE-89 | Improper Neutralization of Special Elements used in an SQL Command ('SQL Injection') |
| 3 | CWE-352 | Cross-Site Request Forgery (CSRF) |
| 4 | CWE-862 | Missing Authorization |
| 5 | CWE-787 | Out-of-bounds Write |
| 6 | CWE-22 | Improper Limitation of a Pathname to a Restricted Directory ('Path Traversal') |
| 7 | CWE-416 | Use After Free |
| 8 | CWE-125 | Out-of-bounds Read |
| 9 | CWE-78 | Improper Neutralization of Special Elements used in an OS Command ('OS Command Injection') |
| 10 | CWE-94 | Improper Control of Generation of Code ('Code Injection') |
| 11 | CWE-120 | Buffer Copy without Checking Size of Input ('Classic Buffer Overflow') |
| 12 | CWE-434 | Unrestricted Upload of File with Dangerous Type |
| 13 | CWE-476 | NULL Pointer Dereference |
| 14 | CWE-121 | Stack-based Buffer Overflow |
| 15 | CWE-502 | Deserialization of Untrusted Data |
| 16 | CWE-122 | Heap-based Buffer Overflow |
| 17 | CWE-863 | Incorrect Authorization |
| 18 | CWE-20 | Improper Input Validation |
| 19 | CWE-284 | Improper Access Control |
| 20 | CWE-200 | Exposure of Sensitive Information to an Unauthorized Actor |
| 21 | CWE-306 | Missing Authentication for Critical Function |
| 22 | CWE-918 | Server-Side Request Forgery (SSRF) |
| 23 | CWE-77 | Improper Neutralization of Special Elements used in a Command ('Command Injection') |
| 24 | CWE-639 | Authorization Bypass Through User-Controlled Key |
| 25 | CWE-770 | Allocation of Resources Without Limits or Throttling |

The memory-safety entries (CWE-787, 416, 125, 120, 476, 121, 122) do not apply to TypeScript code. They apply to native add-ons and to the runtime (synthesis).

### OWASP API Security Top 10:2023

Edition: 2023. URL: https://owasp.org/API-Security/editions/2023/en/0x11-t10/ (redirects to `api-security.owasp.org`). The project page lists no edition newer than 2023.

| Id | Name |
|---|---|
| API1:2023 | Broken Object Level Authorization |
| API2:2023 | Broken Authentication |
| API3:2023 | Broken Object Property Level Authorization |
| API4:2023 | Unrestricted Resource Consumption |
| API5:2023 | Broken Function Level Authorization |
| API6:2023 | Unrestricted Access to Sensitive Business Flows |
| API7:2023 | Server Side Request Forgery |
| API8:2023 | Security Misconfiguration |
| API9:2023 | Improper Inventory Management |
| API10:2023 | Unsafe Consumption of APIs |

## 2. Review rules

Each rule is a check that a reviewer can do on a diff. The source keys are defined after the table.
In the "Catches" column, an OWASP id and a CWE id are separate claims. A CWE id is in that OWASP list only where section 1 or the source column says "maps".

| # | Rule | Catches (OWASP / CWE ids) | Where in this stack | Source + section |
|---|---|---|---|---|
| 1 | Never build SQL by string concatenation or a template literal. Pass values as TypeORM parameters: `where: { id }`, `.where('u.id = :id', { id })`, `IN (:...ids)`, or `dataSource.query(sql, [a, b])` with `$1`. | A05; CWE-89 | Repositories, query builders, raw `query()`, report and search queries | [sqli] "Primary Defenses > Parameterized Queries"; [typeorm-qb] (the part on `:name` parameters); [typeorm-ds] `query` |
| 2 | Map a client-chosen sort column, sort direction, table or column name to a fixed allow-list in code. Emit only the literal `ASC` or `DESC`. | A05; CWE-89 | `orderBy`, `addOrderBy`, dynamic filters of search endpoints | [sqli] "Primary Defenses > Allow-List Input Validation"; [a05] prevention |
| 3 | Never pass a request object, or a field that can be an object, straight into a query filter. Check that each value is a scalar of the expected type. Never build a Redis key, a Lua script or a BullMQ job name from unchecked input. | A05; CWE-943 | TypeORM `where` built from `req.query`, Redis keys, Lua scripts | [nosql] "Prevent NoSQL Injection" (type check before the filter). TypeORM and Redis part: synthesis |
| 4 | Never call `child_process.exec` or a shell with input. Use a library API. When a process is the only way, pass a fixed command and an argument array, and check each argument against an allow-list. | A05; CWE-78, CWE-77 | Scripts, PDF or file tools, CLI wrappers | [node] "Do not use dangerous functions"; [oscmd] (avoid OS commands, separate command and arguments, allow-list commands) |
| 5 | Never pass input to `eval`, `new Function`, `setTimeout` with a string, or `vm` as a sandbox. | A05; CWE-94 | Rule engines, template code, dynamic formulas | [node] "Do not use dangerous functions"; [xss] "Dangerous Contexts" |
| 6 | Validate every input at the boundary. Use a global `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true` and `transform: true`. A DTO must be a class, never an interface or a generic. Validate an array through a wrapper class or `ParseArrayPipe`. Check type, format and meaning on the server, also when the frontend checks the same field. | A05; CWE-20; API3 | Controllers, resolvers, BFF route handlers, Next.js `searchParams` and `[param]` folders | [nest-val] options table, "Stripping properties", arrays and generics notes; [inval] "Input Validation Strategies", "Common Pitfalls"; [next-sec] "Validating client input" |
| 7 | Never write a request body into an entity by spread or `Object.assign` (`repo.save({ ...body })`). Map named, user-editable fields from the DTO. The server sets ids, owner, status, role and audit columns. | A08; CWE-915; API3 | Create and update services, GraphQL mutations, BFF pass-through | [mass] "General Solutions" (allow-list, DTO); [api3]; [a08] maps CWE-915 |
| 8 | Return a response DTO with only the fields that the caller can see. Never return a raw entity, a full row or an upstream response as is. | A01; CWE-200; API3 | REST and GraphQL responses, gRPC replies, Next.js Server Action return values, props of a client component | [api3]; [next-sec] "Controlling return values", "Component-level data access" |
| 9 | For each id from the client, check in the service that the caller can use that record. Put the caller's scope (organization, user, group) in the `WHERE`, or load the record and check it. A role check in a guard alone is not enough. | A01; CWE-639, CWE-862, CWE-863; API1 | Every `findOne`, update and delete by id; GraphQL `node` fields; ids in Kafka messages | [authz] "Validate the Permissions on Every Request", "Ensure Lookup IDs are Not Accessible Even When Guessed"; [nest-authz] (record checks belong in the service); [a01] record ownership; [api1] |
| 10 | Deny by default. A global guard must require authentication on every route and resolver. A public route opts out with one explicit decorator. An admin function checks its own permission. | A01, A07; CWE-862, CWE-306; API5 | Controllers, resolvers, gRPC handlers, health and management endpoints | [authz] "Deny by Default"; [nest-authz] (global guard denies by default); [a01] "Except for public resources, deny by default"; [rest] "Management endpoints" |
| 11 | Verify a JWT with a fixed algorithm list. Reject `alg: none`. Require `iss`, `aud` and `exp`. Keep the token lifetime short. | A07, A04; CWE-347, CWE-287; API2 | Auth guards, the BFF token check, service-to-service tokens | [rest] "JWT"; [a07] (check audience, issuer and scopes); [a01] (short-lived JWT); [a04] maps CWE-347 |
| 12 | Treat each Next.js Server Action and route handler as a public POST endpoint. Check authentication, ownership and input inside it. Never run a change on a GET request or during render. Import database and secret access only in modules marked `import 'server-only'`. | A01; CWE-862, CWE-639, CWE-352 | `"use server"` files, `route.ts`, `proxy.ts`, data access modules | [next-sec] "Authentication and authorization", "Avoiding side-effects during rendering", "Allowed origins", "Preventing client-side execution of server-only code", "Auditing" |
| 13 | Never use `dangerouslySetInnerHTML` with a value that is not sanitized by DOMPurify. Never put a user value in `href` or `src` without a check that the scheme is `http` or `https`. Encode URL parts with `encodeURIComponent`. | A05; CWE-79 | React components, rich text, links built from data | [xss] "Framework Security", "HTML Sanitization", "Output Encoding for URL Contexts" |
| 14 | Never send an outbound HTTP call to a URL or host that comes from input. When it is necessary, allow-list the hosts, turn off redirects, connect only to the validated IP, and block `169.254.169.254`. Limit egress at the network layer. | A01; CWE-918; API7 | BFF proxies, webhook targets, file or image fetchers, `fetch` in Server Components | [ssrf] "Cases > Case 1" (application and network layer), "Deny-list (Last Resort)" |
| 15 | Treat data from another service as untrusted. Validate each consumed Kafka message, gRPC request and upstream response with a DTO or a schema. A global HTTP pipe does not reach a microservice handler unless `inheritAppConfig` is set, so bind the pipe there and throw `RpcException`. | API10; A08; CWE-20, CWE-345 | `@MessagePattern`, `@EventPattern`, gRPC controllers, BullMQ processors, HTTP clients | [nest-ms] (pipes, `RpcException`, `inheritAppConfig`); [api10]; [a08] maps CWE-345. Kafka and BullMQ wording: synthesis |
| 16 | A service authorizes an internal call on its own. A user id or role inside a message or a header is a claim, not a proof. Accept it only from an authenticated caller, in a signed form. | A01; CWE-863, CWE-284 | gRPC metadata, Kafka headers, BFF-to-service calls | [micro] "Service-level authorization", "External Entity Identity Propagation", "Service-to-service authentication" |
| 17 | Never keep a secret in code, a test fixture, a Dockerfile `ENV` or `ARG`, a Kubernetes manifest, a committed config or a `NEXT_PUBLIC_` variable. Read it from the secret manager or a mounted secret. Give each workload only the secrets that it uses. | A07, A02, A04; CWE-798 | `ConfigModule`, Helm and k8s files, CI files, seed data, Next.js env | [next-env] "Bundling Environment Variables for the Browser"; [secrets] "1 Introduction", "2.3 Access Control", "5.1 Injection of Secrets"; [a02] (no static secrets in code or config); [a04] (never commit keys) |
| 18 | Return a generic error body to the client. Never return a stack trace, SQL text, an internal host or a library message. Use 4xx for a client fault and 5xx for a server fault. Use one global exception filter, and mask GraphQL errors in production. | A10, A02; CWE-209, CWE-200 | Exception filters, GraphQL `formatError`, BFF error mapping | [errh] "Objective", "Appendix HTTP Errors"; [rest] "Error handling"; [gql] "Don't Return Excessive Errors"; [a10] maps CWE-209 |
| 19 | Never fail open. A `catch` around an authorization, validation or payment step must deny, never return a default. Roll back a transaction that fails part way. | A10, A01; CWE-636, CWE-755, CWE-390 | Guards, permission lookups, multi-step writes, Kafka consumers | [a10] prevention ("failing closed"); [authz] "Exit Safely when Authorization Checks Fail"; [node] "Error & Exception Handling" |
| 20 | Never log a password, a token, a session id, an `Authorization` header, a connection string, a key, a full request or response body, or PII. Mask or drop such fields. | A09; CWE-532 | Logger calls, HTTP and gRPC interceptors, Kafka payload logs, error filters | [log] "Data to exclude"; [secrets] "8.3 Detection lifecycle"; [a09] maps CWE-532 |
| 21 | Log in a structured format (JSON). Put a user value in a field, never inside the message text. Strip CR and LF and cap the length. Log authentication failures, authorization failures and validation failures with who, what, when and a correlation id. | A09; CWE-117, CWE-778 | Logger setup, interceptors, guards, filters | [log] "Log Injection", "Which events to log", "Event attributes"; [micro] "Logging"; [a09] |
| 22 | Never merge untrusted JSON into an object by keys that come from input. Use `Map`, `Set` or `Object.create(null)` for a dictionary keyed by input. Reject the keys `__proto__`, `constructor` and `prototype` (synthesis). | CWE-1321 | Deep-merge helpers, config overrides, dynamic filters, Redis cache objects | [proto] "Use new Set() or new Map()", "If objects or object literals are required". Key check: synthesis |
| 23 | Deserialize only data formats (JSON, Protobuf). Never use a deserializer that runs code or builds a class named in the data. Check a signature where the integrity of the data matters. | A08; CWE-502 | Kafka payloads, Redis values, BullMQ job data, cookies | [deser] "Avoid native formats", "Only Deserialize Signed Data", ".NET General Precautions" (data must not choose the type); [a08] |
| 24 | Put a server-side limit on every list and every input. Cap the page size, array size, string length and body size. Set a timeout on each outbound call, and a rate limit. Behind a proxy, trust the proxy and keep the throttle count in a shared store. | API4, A10; CWE-770, CWE-400 | Pagination DTOs, `bodyParser` limits, `ThrottlerModule`, HTTP and gRPC clients, BullMQ concurrency | [api4]; [node] "Set request size limits"; [a10] (rate limits and quotas on every resource); [nest-rate] (proxy, Redis storage). Decorator choice: synthesis |
| 25 | In GraphQL, authorize in each resolver, field resolver and `node` lookup. Set depth and amount limits. Turn off introspection, GraphiQL and field suggestions in production. Block batching for sensitive operations. | API1, API4; A01; CWE-862, CWE-770 | GraphQL BFF resolvers and module setup | [gql] "Access Control", "DoS Prevention", "Batching Attacks", "Introspection + GraphiQL" |
| 26 | Never build a `RegExp` from input. Never use nested quantifiers on input. Cap the input length before a match, and anchor the pattern. | API4 (synthesis); CWE-1333 | Validators, search filters, `@Matches` patterns | [node] "Stay away from evil regexes"; [inval] "Regular Expressions (Regex)" |
| 27 | Use `crypto.randomBytes`, `crypto.randomInt` or `crypto.randomUUID` for a token, an id or a code. Never use `Math.random` for a security value. Use AES with GCM. Never write custom crypto. | A04; CWE-330, CWE-338, CWE-327 | Token, reference number and nonce generation, encryption helpers | [crypto] "Secure Random Number Generation", "Algorithms", "Cipher Modes", "Custom Algorithms"; [a04] |
| 28 | Choose each new dependency and its version on purpose, and check its name for typosquatting. CI must install with `yarn install --frozen-lockfile` or `npm ci`. Install scripts run only for an allow-listed package. | A03; CWE-1104, CWE-1357, CWE-1395 | `package.json`, lockfiles, CI pipelines, Dockerfiles | [npm] "2) Enforce the lockfile", "3) Minimize attack surfaces by ignoring run-scripts", "10) Understanding typosquatting"; [a03] |
| 29 | Never build a file path or a storage object name from input without an allow-list. Treat an upload's file name and content type as untrusted. Check the size and the content. | A01; CWE-22, CWE-434 | File export and import, upload endpoints, Cloud Storage object keys | [inval] "File Upload Validation"; [a01] maps CWE-22. Path part: synthesis |
| 30 | Register Helmet (or Nest security headers) before other middleware and routes. Allow CORS only for named origins, and only where a browser calls cross-origin. | A02, A01; CWE-942 | `main.ts` of each NestJS app, BFF CORS config | [nest-helmet] (order of `app.use`, CSP for Apollo); [rest] "CORS"; [a01] (minimize CORS); [a02] maps CWE-942 |

### Source keys

- [a01]: https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/ (prevention part)
- [a02]: https://top10.owasp.org/2025/A02_2025-Security_Misconfiguration/ (prevention part)
- [a03]: https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/ (prevention part)
- [a04]: https://top10.owasp.org/2025/A04_2025-Cryptographic_Failures/ (prevention part)
- [a05]: https://top10.owasp.org/2025/A05_2025-Injection/ (prevention part)
- [a07]: https://top10.owasp.org/2025/A07_2025-Authentication_Failures/ (prevention part)
- [a08]: https://top10.owasp.org/2025/A08_2025-Software_or_Data_Integrity_Failures/ (prevention part)
- [a09]: https://top10.owasp.org/2025/A09_2025-Security_Logging_and_Alerting_Failures/ (prevention part)
- [a10]: https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions/ (prevention part)
- [api1], [api3], [api4], [api10]: https://owasp.org/API-Security/editions/2023/en/0x11-t10/ (the entries API1, API3, API4, API10)
- [node]: https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html
- [inval]: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- [sqli]: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
- [nosql]: https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html
- [oscmd]: https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html
- [log]: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- [errh]: https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html
- [secrets]: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- [ssrf]: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- [deser]: https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html
- [proto]: https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html
- [authz]: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- [mass]: https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html
- [xss]: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- [gql]: https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html
- [npm]: https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html
- [rest]: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
- [micro]: https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html
- [crypto]: https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- [nest-val]: https://docs.nestjs.com/techniques/validation
- [nest-ms]: https://docs.nestjs.com/microservices/pipes
- [nest-authz]: https://docs.nestjs.com/security/authorization
- [nest-rate]: https://docs.nestjs.com/security/rate-limiting
- [nest-helmet]: https://docs.nestjs.com/security/helmet
- [typeorm-qb]: https://typeorm.io/docs/query-builder/select-query-builder/
- [typeorm-ds]: https://typeorm.io/docs/data-source/data-source-api/
- [next-sec]: https://nextjs.org/docs/app/guides/data-security
- [next-env]: https://nextjs.org/docs/app/guides/environment-variables

## 3. What tools catch, and what review must catch

### eslint-plugin-security

Source: https://github.com/eslint-community/eslint-plugin-security (README rules table). The README warns that the plugin "finds a lot of false positives which need triage by a human".

The rules, all in the `recommended` config: `detect-bidi-characters`, `detect-buffer-noassert`, `detect-child-process`, `detect-disable-mustache-escape`, `detect-eval-with-expression`, `detect-invisible-characters`, `detect-new-buffer`, `detect-no-csrf-before-method-override`, `detect-non-literal-fs-filename`, `detect-non-literal-regexp`, `detect-non-literal-require`, `detect-object-injection`, `detect-possible-timing-attacks`, `detect-pseudoRandomBytes`, `detect-unsafe-regex`.

It covers part of rules 4, 5, 26 and 29, and gives a weak signal for rule 22 (`detect-object-injection`). It does not see SQL, access control, DTOs, logs or outbound URLs.

### npm audit

Source: https://docs.npmjs.com/cli/v11/commands/npm-audit
It reports known-vulnerable package versions from the registry advisory data, and it needs a lockfile. `--audit-level` sets the severity that fails CI. `npm audit signatures` checks registry signatures and provenance attestations. It covers the "known vulnerable version" part of rule 28. It does not catch a typosquatted or a malicious new package with no advisory.

### Semgrep

Source: https://docs.semgrep.dev/supported-languages
JavaScript and TypeScript are "Generally available", with "Cross-file dataflow analysis" and "Framework-specific control flow analysis". Semgrep Supply Chain adds "Reachability analysis" and can detect malicious dependencies. The page names no framework. A registry search found no rule for TypeORM SQL injection; this is not confirmed. The SSRF cheat sheet links Semgrep rules for SSRF ([ssrf] "Semgrep Rules").

### Sonar

Not checked. `rules.sonarsource.com` now redirects to a page that shows rules only after a SonarQube login.

### Secret scanning

The Secrets Management cheat sheet recommends secret detection before a commit or a PR ([secrets] "8.1 General detection approaches"). No scanner product was checked.

### Where review must focus (synthesis)

eslint-plugin-security sees a pattern in one file. Semgrep follows data across files, but no checked tool knows who owns a record or which fields a caller can see. Review must therefore focus on these rules:

- Rules 7, 8, 9, 10, 12, 16 and 25: ownership, object and field access, deny by default. No checked tool claims to find these.
- Rule 3: a typed object passed into a TypeORM `where` looks like a safe call to a linter.
- Rules 14 and 15: whether a URL or a message field is trusted depends on the business context, which a tool does not have.
- Rules 19 and 20: a `catch` that returns a default, and a secret inside a structured log field, are valid code to a linter.
- Rule 24: a missing `@Max` on a page size has no pattern to match.

## Not checked

- Node.js `child_process` docs: the `execFile` and `spawn` advice in rule 4 rests on the OWASP pages only.
- class-validator docs: decorator names such as `@Max`, `@ArrayMaxSize` and `@ValidateNested` were not read.
- NestJS CSRF and CORS pages, Kubernetes NetworkPolicy, GKE Workload Identity, Google Secret Manager, Redis, BullMQ and KafkaJS docs.
- `yarn audit` for Yarn 1 repos.
- Sonar rules for TypeScript, and the Semgrep registry rule list.
- The release date of OWASP Top 10:2025.
- The exact section heading names of the OWASP Top 10:2025 pages and of the OS Command Injection cheat sheet.
- CWE-943, CWE-1321, CWE-1333 and CWE-400 were checked by name only, not by their mapping to an OWASP category.
