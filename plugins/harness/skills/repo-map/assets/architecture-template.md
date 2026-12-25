# Architecture · <repo>

## Target

The best practice inside the stack, from `references/<stack>.md` of the skill `repo-map`. New code follows it. The first rows name a base choice only when the code shows it in two ways, such as two routers, or when it changes the target.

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
- Glossary: <its path, when it sits in another repo>

## Rules

- <A rule that an agent tends to break, with its reason: "Do not import the repository of another module, because only its service saves its entities.">

## Gaps to target

The places where the code of today differs from the target. Do not copy them. Fix one when a change touches it, but ask the owner first when the fix moves code or rules.

- <The gap, its place, and the fix.>

### Missing checks

What the type check, the lint and the tests let through, from `references/checks.md` of the skill `repo-map`. The owner picks which one to turn on.

- <`rule or flag`: what gets past without it. Write "none" when the repo has them all.>

## Commands

- Install: <command>
- Test: <command>
- Verify: <the command of the `verify` skill, or "none yet">
- Lint: <the command, and what it enforces, such as the direction of imports>
