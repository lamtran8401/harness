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

## Rules

- <A rule that an agent tends to break, with its reason: "Do not import the repository of another module, because its service holds the rules.">

## Gaps to target

The places where the code of today differs from the target. Do not copy them. Fix one when a change touches it.

- <The gap, its place, the fix, and its size: S, M or L.>

## Commands

- Install: <command>
- Test: <command>
- Verify: <the command of the `verify` skill, or "none yet">
- Lint: <the config file, and which rules of `code-style` it enforces; or "none: the rule `code-style` holds">
