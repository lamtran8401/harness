# Dependencies of a merged module

When shallow modules merge into one deep module, each dependency of the cluster decides how the new module is tested. Sort each dependency into one kind first.

| Kind | Examples | How to test the merged module |
|---|---|---|
| In memory | pure logic, an in-memory store | through its interface, with no fake |
| Local stand-in | Postgres with PGlite, a file system in memory | with the stand-in running in the test |
| Owned, over the network | a service of the same team | a port at the seam, an HTTP adapter for production and an in-memory adapter for the test (ports and adapters, Alistair Cockburn) |
| Third party | a payment or mail provider | a port at the seam, and a fake adapter in the test |

## Rules of a seam

- Add a port only when two adapters exist, such as production and test. One adapter adds indirection and nothing else.
- A seam inside the module can serve its own tests. Keep it private; the interface of the module stays the only public seam.

## Tests after a merge

- Write the tests at the interface of the merged module, on what a caller sees.
- Delete the old tests of the shallow modules once the new tests cover them. They test an inner shape that no longer exists.
- A test that changes when only the inside changes reaches past the interface. Move it to the interface.
