---
name: grill-me
description: Grills the owner relentlessly about a plan, a decision or an idea, one round of questions at a time. Use when the owner says "grill me" or wants to stress-test a plan.
---


Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round. Then wait for the user's answers before the next round.

Ask each round with the `AskUserQuestion` tool:

- Before the call, write the facts that the round depends on in the chat, as a short table. Do not repeat them in the questions.
- Ask at most 4 questions in one call. When the frontier holds more, ask the 4 most blocking questions first. Ask the rest in the next call of the same round.
- Give each question 2 options, in this order:
  1. Your recommended answer, with "(Recommended)" at the end of its label.
  2. The strongest other option.
- Do not add a third option for a typed answer. The tool adds "Other" by itself, and the owner types an own answer there.
- Write the trade-off of each option in its description, in one sentence.
- Make each question stand alone: name the thing that it is about and the fact that it depends on. The owner can see only the question dialog.
- Keep each header to 12 characters or fewer.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the owner's. When a question needs a fact from the files or the tools, send a helper agent with a fresh context to find it. Never ask the owner for a fact that you can look up. The _decisions_ are the owner's: put each to the owner and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed.

End with a summary in the chat, and write no file. It holds:

- each settled decision, with its reason;
- each point that stays open;
- each fact that you assumed and did not check.

Choose the shape that fits the topic. Use a table for decisions that share the same fields. Use a tree when the decisions hang off each other, as in a design. For a plan under stress test, give what still holds, what changed and the risks that remain.

Do not act on the decisions until the owner confirms the summary.
