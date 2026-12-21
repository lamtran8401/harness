---
name: tidy
description: Checks the code that a change touched against `ARCHITECTURE.md` and the rest of the repo, for copies and misplaced code, and fixes them. Use before the last commit of a change, or when the owner says "tidy" or "look for copies". For a general clean-up of a diff, the built-in `/simplify` fits.
---

# Tidy

A change is handed in complete and clean. This step keeps the structure right before anyone reads the code.

## Look for

- A block of code that now exists twice or more. Search the repo for code that looks like the new code, not only the files that the change edited.
- The fields of an entity copied by hand to change one field.
- A type, a constant or a list of values in the wrong file, as the repo map (`ARCHITECTURE.md`) places them.
- A type or a list of values that two apps copy, such as the API and the web app.
- Logic that belongs in another module, or an import that goes against the direction of the repo map.

## Fix

- Fix each problem that the change made or made worse, within the change. Extract shared code at its second use, next to the code that uses it.
- Put a refactor in its own commit, before the feature commit, when the change extracts or moves code.
- A copy belongs to the change when the change adds one more use of it, or edits code next to it. For example, a 404 block that exists in two services and that the change adds to a third belongs to the change. Fix it.
- Do not fix an old problem that the change does not touch. List it with its file for the change report.
- Keep `ARCHITECTURE.md` current: a change that adds a part or closes a gap to the target updates it in the same commit.
- Run the checks of the repo again after the fixes.

## Output

A short list for the change report (skill `change-report`): what you fixed, and what you left, each with its file.
