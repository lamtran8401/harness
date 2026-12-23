# Architecture · <repo>

<One sentence: what the repo does for its users, and its apps.>

## Stack

The base choices of the repo. A change of one is a migration that the owner decides.

- <Framework and major version, such as "NestJS 12" or "Next.js 16, Pages Router".>
- <Data layer, transport, styling, and the package manager with the workspace layout.>

## Target

The best practice inside the stack, from `references/<stack>.md` of the skill `repo-map`. New code follows it.

| Choice | Target | Why |
|---|---|---|
| <Module shape> | <such as "one module for each business capability"> | <the reason, or the ADR by its workspace path> |

## Parts

| Part | Path | Holds | Can import |
|---|---|---|---|
| <business capability> | <`path/`> | <the business steps that it owns> | <the parts and the shared code that it can use> |

## Dependencies

```
<a one-way graph, such as:
web ──▶ contracts ◀── api
api/<capability> ──▶ api/common>
```

## Examples

New code follows the shape and the names of these.

- Flow: <the folder of one module with its `*.flow.ts`, or "none yet">
- Screen: <the folder of one feature with its `*.screen.tsx`, or "none yet">

## Rules

- <A rule that an agent tends to break, with its reason: "Do not import the repository of another module, because its service holds the rules.">

## Gaps to target

The places where the code of today differs from the target. Do not copy them. Fix one when a change touches it.

- <The gap, its place, and the fix.>

### Missing checks

What the type check, the lint and the tests let through, from `references/checks.md` of the skill `repo-map`. The owner picks which one to turn on.

- <`rule or flag`: what gets past without it. Write "none" when the repo has them all.>

## Commands

- Install: <command>
- Test: <command>
- Verify: <the command of the `verify` skill, or "none yet">
- Lint: <the command, and what it enforces, such as the direction of imports>
