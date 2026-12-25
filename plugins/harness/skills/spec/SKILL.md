---
name: spec
description: Rewrites a user story, a ticket or a request into one clear `spec.md` with the need, the constraints, acceptance criteria with their source, and the questions for the PO. Use when work starts that adds a flow, a module or a screen, or that changes what a flow does, also when the request is one sentence. Not for a fix, a new field or a new case of a rule, which needs no file.
---

# Spec

Goal: one `tasks/in-progress/<task>/spec.md` that the owner reads once, and that a later session needs nothing else for.

A user story often comes from a person who does not see the system. It mixes the wish with a solution. It puts three behaviours in one criterion, uses one word for two states, and leaves out what goes wrong. Find what the person needs, and write that. Do not translate the story line by line. A clear request of one sentence gets a spec of ten lines.

## Before you write

Read the code that the story touches, `docs/glossary.md` and `ARCHITECTURE.md`. Most gaps show only there: a state that the story does not name, a second box in the order, a value that comes late.

When the story has a word that the glossary lacks, or uses one in another sense, use the skill `harness:domain-modeling`. Write the spec in the word of the glossary, and say once which word of the story it stands for.

Then list each system that the story needs, such as payment, refund, mail, stock or login. Search for the code that calls it. A system that you cannot find is a question for the owner, never an assumption.

## The parts

Write them in this order, and leave out a part that has no line. In the `tasks/` of a workspace, use the language of the owner. In a repo that is opened alone, use English. The heading `## Acceptance criteria` and the words `Test:` and `Proof:` stay in English, because the script of the skill `harness:self-review` reads them.

1. **Need.** Who needs what, and why, in three sentences or fewer.
2. **Constraints.** A fact of the system or a rule of the business that limits each answer, and what is not in this task.
3. **Acceptance criteria.** A numbered list, one behaviour each, in a sentence that a tester can fail. Say what happens, not how the code does it. Each one ends with its source:

   | Source | Means |
   |---|---|
   | `(US)`, `(US AC1)` | The words of the story say it, and they can mean nothing else |
   | `(PO, <date>)`, `(owner, <date>)` | This person answered it |
   | `(code)` | The system does it today, and must keep it |
   | `(proposed)` | You filled a gap, or you chose one of two meanings. Nobody confirmed it |

   Put the proposed ones last, under a line that says that nobody confirmed them. A criterion keeps its number, because people name it by number: when someone confirms it, change its source, move it up and keep its number. After the build, each criterion gets the title of its test on an indented line below it: ``Test: `refuses a late return` ``.
4. **Decisions.** How to build it, only where the owner could disagree: the choice, what was rejected and why, and who decided.
5. **Order.** Only when a wrong order breaks something in production: several repos, a migration, an old and a new version that run together. One line for each step, with its check and the way back. The order of the build needs no line, because the frame holds the contracts.
6. **Questions.** For the PO first, then for the owner. Three or fewer in total.
7. **Notes.** For the next session: a fact that took effort to find, with its limit and its evidence, what was tried and is not the cause, and what nobody checked. Name a function, never a line number.
8. **Original.** The story, word for word, with its link. Delete a file of the task folder that holds only this text.

## Questions

- Ask first what costs the most when the guess is wrong. Take the likeliest answer for the rest, and mark it `(proposed)`.
- One question asks one thing, in the words and the language of the story. Give your proposal, and what changes with the other answer. When several systems are missing, name them all in Constraints, and ask only about the one that decides the most.
- When an answer comes, change the criterion and its source, and delete the question. Silence is no answer: the line stays `(proposed)`, and you build it as it stands.

## Limits

- **Never show a guess as the word of the PO.** Take each criterion marked `(US)`, and point to the words of the story that say it. When you added a detail, such as "at once", "automatic" or "without a confirm step", the criterion is `(proposed)`, or you split it.
- **Twelve criteria or fewer, each with one behaviour.** A gap becomes a criterion only when the PO could want the other answer. Else it is a scenario of the frame, and the owner reads it there. Drop one that every screen of the repo has already, such as "shows an error". Never put two behaviours in one line to stay under twelve: when more are left, the story is more than one task. Name the tasks, write the spec of the first one, and put the others in "not in this task".
- Each sentence of the story ends up in a criterion, a constraint, a question or "not in this task". Tell the owner when you change or drop what the story asks.
- Write no type, no function and no flow. The frame says that in code. When the spec must name existing code, name it in Notes, and say what it does in the other parts.

## Then

When the owner asked only for the spec, show it and stop. Else go on to the skill `harness:draft-frame`, and show the spec and the frame together. A sentence that sounds right is easy to accept, and the wrong reading shows only in the types and the screen.

Stop before the frame only when the other answer to an open question gives another frame. Then show the questions, what you changed in the story, and nothing else.
