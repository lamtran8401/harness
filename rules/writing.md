# Writing

These rules hold for code comments, error messages, test names, documents, commit messages and pull requests. Chat is free.

- Put the answer first, and keep it short.
- Write the current fact: how it works today. Git and the pull request keep the story.
- Use words that a stranger knows. A label such as "option 2" means nothing to a reader who was not in the chat; name the thing, and define a new word once.

## Simplified Technical English

Files, code comments, commit messages and the text of a PR follow Simplified Technical English (STE). `node ~/.claude/harness/tools/ste-check/ste-check.ts <file>` reports each sentence over 25 words and a short list of banned words, such as "should", "may" and "very". A file passes at 80%. The tool cannot check these:

- Write an instruction in 20 words or fewer, in the imperative and the active voice. Use "must" for a requirement and "can" for a possibility.
- Keep a paragraph to one topic and 6 sentences or fewer. Keep the articles. Write no idioms.
- In an explanation, give a concrete case before the general rule.
- Use one term for one meaning, and real numbers and names: "2,000 req/s", not "high load".
- Write a fact that is not known as not known. Put a condition before its instruction.
- Write paths, commands and field names as code.

## Documents

`~/.claude/rules/harness/work-items.md` shows the shape of a short document.

- A document holds the current state. When a part is done, replace its record with a summary of a few lines, and move a long record to `docs/references/<topic>.md`.
- Use a table for items that share fields, and a list for steps or parallel points.
- Link to a source instead of a copy of it. Do not open by repeating the title, or close by repeating the body.
- Add a panel ("In short", "Good to know" or "Watch out") only when a reader who scans gains from it: 3 sentences or fewer, and 3 panels or fewer for each document.
