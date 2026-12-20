# Writing

These rules hold for code comments, error messages, test names, documents, commit messages and pull requests.

- Put the answer first, and keep it short.
- Write the current fact: how it works today. Write no "used to" and no "then we decided". Git and the pull request keep the story.
- Use words that a stranger knows. A code such as "G2", a label such as "option 2" or a new word such as "framing" means nothing to a reader who was not in the chat. Name the thing, and define a new word once.

## Simplified Technical English

Files, code comments, commit messages and the text of a PR follow Simplified Technical English (STE). Chat is free. `node ~/.claude/harness/tools/ste-check/ste-check.ts <file>` lists each long sentence and banned word in Markdown, and the share of sentences that pass. A file passes at 80%.

### Sentences

- A sentence has 25 words or fewer. An instruction has 20 or fewer, in the imperative and the active voice.
- Use "must" for a requirement and "can" for a possibility. Never use "should", "may" or "might".
- A paragraph has one topic and 6 sentences or fewer.
- Use one term for one meaning. Write no idioms, no "etc." and no intensifiers such as "very".
- Write no filler, such as "it is important to note", "robust" or "seamless".
- Write a fact that is not known as not known.
- Use real numbers and names: "2,000 req/s", not "high load".
- In an explanation, give a concrete case before the general rule.
- Keep the articles. Put a condition before its instruction.
- Write paths, commands and field names as code. A table cell of four words or more counts as a sentence.

### Documents

`~/.claude/rules/harness/work-items.md` shows the shape of a short document.

- Use a table for items that share fields, and a list for steps or parallel points.
- Write the decisions and the facts that a reader acts on.
- Link to a source instead of a copy of it.
- Do not open by repeating the title. Do not close by repeating the body.
- A document holds the current state. When a part is done, replace its record with a summary of a few lines.
- Move a long record, such as the tables of a finished trial, to `docs/references/<topic>.md`, and link it.
- A document has no line limit. The reviewer judges the length.
- Add a panel ("In short", "Good to know" or "Watch out") only when a reader who scans gains from it. A panel has 3 sentences or fewer, never repeats the body, and a document has 3 panels or fewer.
