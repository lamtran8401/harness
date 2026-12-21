---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs}"
  - "**/*_test.*"
  - "**/test_*.py"
---
# Tests

## Write a test

- Write only the tests that matter: one for the normal case, one for each special case of the spec, and one for an input that the code must reject.
- Before you add a test, look for a test of the area that proves the behavior already. Extend it when it does.
- Name a test so that a person can read it. Say what works for the user, such as `leaves out a deleted note`. Never write "test 1" or "AC2 works".
- A test checks one behavior. It does not call the network, the database or the clock directly. Use the test doubles of the area.
- Test what a user sees: a return value, a response, a row, a rendered text. A test of a CSS class or of an inner call breaks on a restyle and never catches a real bug.

## A test must be able to fail

- See a new test fail for the right reason before the code change. A test that passes before the change proves nothing: change it or delete it.
- A test that checks only that something came back passes whatever the code does. So does a test that computes the expected value with the code's own formula. The Defects part of the rule `coding` names more asserts that prove nothing.
- Never write a snapshot with `--update` before the code exists. Check the expected output by hand.

## A failing test

- Find the cause before you change a test. Change a test only when the criterion changed.
- Never weaken a test to make it pass.
- Never skip, disable or comment out a test without the owner's approval. A test in a comment counts as a skipped test.
