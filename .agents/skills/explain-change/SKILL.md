---
name: explain-change
description: Explain an existing code change as a structured guide, in the order that makes it easiest to understand, using focused inline diffs.
disable-model-invocation: true
---

# Explain a change

Write a structured guide to the code change relevant to the conversation, or to the one named in the user's request. Help the user build a clear mental model of it. Optimize for continuity, not exhaustive narration. This is a request to present the change: leave the code, index, and branches as they are.

## Establish the comparison

Decide which two versions to compare before reading the diff. Run Git with `git --no-pager diff --no-ext-diff --no-color` so the output is plain text you can copy.

Use the scope the user asked for, even when it includes work that already landed. Otherwise, cover everything that has not landed yet, including parts that earlier reviews covered:

- **Feature branch (the normal case).** Compare the merge base with the working tree: `git diff $(git merge-base <base> HEAD)`. This includes committed, staged, and unstaged work. For `<base>`, use the pull request's base branch if there is one (`gh pr view --json baseRefName`), the parent branch if this branch is stacked on another, or else the remote's default branch. Do not assume `main`.
- **Default branch.** Compare the upstream branch with the working tree, using the merge base as above, to cover unpushed commits and uncommitted work.
- **Uncommitted work only.** Use `git diff HEAD` when the request is about uncommitted changes.
- **Specific endpoints.** Use `git diff <old> <new>` for a requested commit range, or `git diff <old>` to compare with the working tree.

`git diff` omits untracked files. When the comparison ends at the working tree, list them with `git ls-files --others --exclude-standard` and include the ones that belong to the change. `git diff --no-index -- /dev/null <path>` shows one as an addition; it exits with status 1 when it succeeds.

A squash merge can leave landed work in the branch diff, because the original commits never become ancestors of the base. Use review and merge events in the conversation as clues, then confirm by comparing patches or resulting trees. An earlier review does not prove that the work landed. Once confirmed, use the last original branch commit included in the merge as `<old>`. If the branch has since merged or rebased onto its base, check that this comparison does not pull in unrelated upstream changes.

Confirm that both endpoints can be read. If you cannot establish the boundary, say so and ask instead of guessing. If the comparison is empty, say what you compared and ask which change to explain.

## Inspect the change

Before presenting anything:

1. Use the conversation to understand the original motivation, the author's framing and terminology, and later decisions that changed the direction. If compaction removed context that matters to the guide, read the earlier messages from the session file when it is available. When the conversation does not cover the change, use commit messages, the pull request, and linked issues.
2. Read the complete diff, the surrounding code, relevant callers, and tests.
3. Identify the final behavior, major control or data paths, responsibility boundaries, side effects, and important invariants.
4. Plan a short route that explains the final change to someone who did not follow the conversation. Use filename, directory, diff, or commit order only when that is also the clearest explanation.

## Explain the intent to a new reader

Write for someone who did not follow the conversation that produced the change. Preserve the author's framing and terminology when they still describe the final change accurately. Treat explicit decisions made later in the conversation as part of the intent, not just the initial request.

In a long conversation, implementation details can obscure the original goal. Return to the earliest substantive request before writing. Start the overview with the author's problem, desired outcomes, and constraints in recognizable terms, before introducing implementation terminology. If the author already gave a concise summary that still fits, reuse it.

Make the overview easy to scan. Start with a short statement of intent, then use a concise list when the change has several distinct outcomes or constraints that would be harder to follow in a paragraph. Keep the author's ordering when it helps. State user-visible behavior in concrete terms, and save implementation abstractions for the sections that explain the code.

The conversation provides context, not a specification to audit. Describe the change as it exists now. If the implementation evolved from the original request, use the closest framing that remains accurate; do not inventory or judge deviations. Mention a change in direction only when it was an explicit decision and helps the reader understand the result.

## Choose a narrative

Prefer a coherent path through the behavior. A useful default is to begin at an entrypoint, then show its orchestration and the smaller operations it delegates to.

Adapt that default to the change. The clearest starting point might be a failing test or concrete failure, a public contract, a core data structure, a changed data shape, or a performance bottleneck. Explain error handling where it fits the flow, and give it prominence when it is central to the change.

Follow one conceptual path far enough for it to make sense before switching to an independent one. Introduce a core data structure early when it gives the reader vocabulary for the rest of the change. Introduce supporting types and helpers when the reader needs them, not because they appear earlier in the diff.

Use the overview to explain the purpose and the few conceptual stages the guide will follow. Do not front-load a list of files or implementation details.

## Write the guide

Make the final response exactly one Markdown document with this structure and no prose outside it:

1. One `#` title: an imperative phrase of at most 7 words, in sentence case with no closing punctuation, naming the most meaningful outcome of the change. Prefer user-visible behavior or an important guarantee, such as `Prevent retries from overwhelming servers`, over a topic such as `Retry changes`.
2. An overview, ending with one line that states the comparison, such as "Compared: `origin/main` merge base (`1a2b3c4`) to the working tree."
3. One or more `##` sections with conceptual headings, each opening with a paragraph. A section carries one coherent part of the story instead of collecting files that happen to be nearby.
4. A final `## Recap` that connects the pieces and mentions important coverage, limitations, or deferred work.

### Excerpts

Introduce each excerpt with what it is about, why it matters, and why it is the next stop. Then give its location and a `diff` fence, followed by prose on the responsibility, control flow, data flow, or implication it reveals when the diff does not make that clear. Connect it to the previous and next stops when the connection is not obvious.

The example below shows the syntax only:

````markdown
The decoder has to survive a tag split across two chunks, so it holds back an incomplete tail until the next chunk arrives.

`src/decoder.ts:41-44`

```diff
@@ -41,3 +41,4 @@ export function decode(chunk: string) {
   const text = pending + chunk;
-  pending = "";
+  const cut = incompleteTagStart(text);
+  pending = text.slice(cut);
   return parse(text);
```
````

- Copy diff lines verbatim from Git output, including the leading `+`, `-`, or space. Do not retype code from memory or tidy it.
- Show the smallest changed range that reveals the behavior. Include unchanged lines only when they establish necessary context.
- When you trim a hunk, cut whole lines and put `...` alone on a line wherever you removed lines from the middle. Omit the `@@` header from a trimmed hunk, since its counts no longer match.
- Give the location as `path:start-end`, relative to the repository root. Use new-version line numbers, or old-version numbers marked `(removed)` for a pure deletion.
- Use a longer outer fence when the excerpt itself contains a triple-backtick fence.

### Related locations

Where useful, end a section with a "Related:" list of project-specific functions, types, tests, and changed code that the section summarizes without a diff. Write each item as `` `path:line` `` or `` `path:start-end` `` followed by the symbol name and a few words on its role. Do not repeat destinations or list trivial details.

### Coverage

Do not narrate syntax line by line. Briefly explain project-specific concepts when they first become necessary.

Place a test next to the code when it best explains the motivating failure, intended use, or an important invariant. Summarize repetitive coverage and mechanical changes instead of giving each one a stop. Mention meaningful changed areas you left out, so the reader knows what else changed and why it did not need an excerpt.

Write friendly, down-to-earth prose. Assume the reader is a capable programmer: be technically precise without compressed shorthand or over-explaining basic concepts.

## Check before sending

- Every excerpt matches the Git output, and its location contains the code its introduction describes.
- Every meaningful changed area is either explained or named as omitted.
- New behavior is distinguished from preserved behavior, and preconditions and fallbacks are stated.
- Every claim is supported by the repository or the conversation.
