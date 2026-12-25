# Compare interfaces before you choose

The first shape of an interface is rarely the best (John Ousterhout calls this "design it twice"). For an interface that many callers will use, draft shapes that differ in kind, then choose.

## Steps

1. Write the problem for the owner: the constraints that each shape must meet, and the dependencies with their kind (`dependencies.md`). Add a short code sketch that makes the constraints concrete. Show it, then go on.
2. Write 2 or 3 shapes yourself, each with one aim:
   - The fewest entry points, at most 3.
   - The most use cases and the most room to extend.
   - The easiest common case for the most frequent caller.
   - A fourth, when a dependency crosses the network: ports and adapters.
3. Give each shape its interface: the types, calls, invariants, order and errors. Add one example of a caller, what it hides, and where it is weak.
4. Show the shapes one after the other, then compare them on depth, on where a change lands, and on where the seam sits. Recommend one, or a mix of two, and say why.

## Gotchas

- Use the terms of `docs/glossary.md` in each shape.
- Shapes that share an aim are versions of one shape. Each aim must pull in another direction.
- Helper agents in a fresh context give shapes that differ more, but each one costs its own tokens. Start them only when the owner asks.
