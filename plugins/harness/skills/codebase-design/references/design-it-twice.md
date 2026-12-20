# Compare interfaces before you choose

The first shape of an interface is rarely the best (John Ousterhout calls this "design it twice"). For an interface that many callers will use, draft shapes that differ in kind, then choose.

## Steps

1. Write the problem for the owner: the constraints that each shape must meet, and the dependencies with their kind (`dependencies.md`). Add a short code sketch that makes the constraints concrete. Show it, then go on.
2. Start 3 helper agents in parallel, each in a fresh context. Each brief holds the files, the coupling, the kinds of dependency and one aim.
   - The fewest entry points, at most 3.
   - The most use cases and the most room to extend.
   - The easiest common case for the most frequent caller.
   - A fourth, when a dependency crosses the network: ports and adapters.
3. Each helper returns its interface: the types, calls, invariants, order and errors. It adds one example of a caller, what it hides, its adapters, and where it is strong or weak.
4. Show the shapes one after the other, then compare them on depth, on where a change lands, and on where the seam sits. Recommend one, or a mix of two, and say why.

## Gotchas

- Give each helper the domain terms of `docs/glossary.md`, so that the shapes use one language.
- Three helpers that start from one brief return three versions of one shape. Each aim must pull in another direction.
