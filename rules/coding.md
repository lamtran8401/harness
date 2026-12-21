# Code

These rules hold for every code file of an area.

- Follow the conventions of the area first. Reuse a helper of the area before you write a new one.
- Write the failing test first.
- Add no dependency that the plan did not name.
- Names follow the Business view part below. Functions, types and design follow the rule `code-style`; queries, access, output and logs follow the rule `security`. `code-style` loads with a TS or JS file; `security` loads with most code files.

## Business view

The code reads as the business flow that it serves, in the words of the business, so that a reader who knows the business can follow an entry function.

- Name each file, module, function, type and variable after the business concept or step that it holds: `cancel-order.ts`, `refundPolicy`, `chargePayment`. Never use a word that names only a shape, such as `utils.ts` or `handleData`. Never start a name with `process`, `do`, `manage` or `perform`, or end it with `Info`, `Helper`, `Util` or `Manager` when a business noun exists. Use `handle` for an event only.
- Use the words of the business, not of the storage, the screen or the framework: `getDraft`, not `getDraftRecord`. Never coin a word and never cut one: `userId`, not `usrId`.
- Keep one term for one concept across the code, the tests, the API, the tables and the docs. An `Order` stays an order in the controller, the service and the page. Take the term from `docs/glossary.md` when it exists, and add a new term there first (skill `domain-modeling`).
- Write an entry function as about 6 steps of its business flow, each a named call in business words: `validateCart`, `reserveStock`, `chargePayment`, `sendReceipt`. Give each check a named predicate, such as `isRefundable`. Put the technical detail in the functions that the steps call.
- In a new repo or a new module, group code by business capability, such as `orders/` and `billing/`, not by technical kind alone, such as `helpers/`. Follow the layout of the framework inside each capability. In an existing repo, follow its layout.
- A design names the business rule or step that each part serves. When the business flow and the code disagree, ask the owner before you build.

## Comments

- Match the comment density of the code around it. Let a clear name or a small function say what the code does.
- Give complex logic one short comment: what it does and why.
- Write no history, no ticket id and no old code in a comment, because git and the pull request keep them.

## Defects

A review sends work back for these, and only these. A break of the rule `code-style` is a nit.

- A swallowed error: a catch that hides a failure, or an error that turns into a default with no word.
- A floating promise: a promise that nothing awaits, returns or catches.
- A secret in a log, in an error text or in a commit.
- Dead code: a function, a branch, a flag or a file that nothing reaches.
- A duplicate helper: a new function that does what a helper of the area does.
- A skipped test: a test that is skipped, disabled or in a comment, with no approval of the owner.
- A test that cannot fail: it passes on the base, or it asserts only a mock call, a constant, `toBeDefined` or `not.toThrow`.
- A break of the rule `security` in the code that the change adds or edits.
- A break of the Business view part in a name that the change adds to a file, a module, a type or an exported function: a shape name, or a second term for one concept. It spreads from the code into the reading and the structure. A local name, such as a loop variable, is a nit.
