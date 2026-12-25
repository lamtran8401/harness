# Writing

- Write everything that lives in a repo or on GitHub in English: documents, comments, test names, commits and pull requests. The `tasks/` of a workspace are for the owner only, so use their language there. Write other documents in Vietnamese, and keep technical terms and business keywords in English.
- Put the main point first. Write one idea in a sentence.
- Write what is true now. Git keeps the history.
- A commit says the result: `fix(returns): refund the paid amount`.
- A pull request says what changed, why, where to start reading, and how to test it.
- Name no AI tool in a commit or a pull request.

## English text

English text follows Simplified Technical English. Run `ste-check <file>` on each Markdown file that you change. It reports sentences over 25 words and banned words such as "should" and "very". A file passes at 80%. The tool reads English only, and it cannot check these:

- Write an instruction in 20 words or fewer, in the imperative and the active voice.
- Use "must" for a requirement and "can" for a possibility.
- Keep a paragraph to one topic and 6 sentences or fewer. Keep the articles. Write no idioms.
- Give a concrete case before the general rule.
- Use one term for one meaning, and real names and numbers: "2,000 req/s", not "high load".
- Write a fact that is not known as not known. Put a condition before its instruction.
- Write paths, commands and field names as code.
