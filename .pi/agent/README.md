# Pi config

## Extensions:

### External

* Subagents, via `npm:@tintinweb/pi-subagents`
* Permissions, via `github.com/yrahul3910/pi-permission-system`, a fork that adds vouching, potentially dangerous subcommand/option registry, and `bg_start` routing through bash policy (configured in `pi-permissions.jsonc`). A tool-level allow does not approve every background command.
* Claude Code compatibility, via `https://github.com/earendil-works/pi-claude-code`
* MCP servers are configured natively in `mcp.json`.
* `npm:pi-voice-stt` (disabled) - speech to text using either a local model or OpenRouter (see `stt.json`). `setup.sh` builds a local server into `~/projects/` ([`macos-speech-server`](https://github.com/dokterbob/macos-speech-server) on macOS, [whisper.cpp](https://github.com/ggml-org/whisper.cpp) with `large-v3-turbo` on Linux, CUDA when `nvcc` is present) and installs `stt-server`, which starts whichever one applies on `127.0.0.1:8080` to match the `local` profile. [`qwen3-asr`](https://github.com/Quantatirsk/qwen3-asr#local-development) is a Linux alternative.

On Linux, `pi-voice-stt` will likely use `ffmpeg` through PipeWire/PulseAudio, so inspect sources with

```
pactl list short sources
# or, for pipewire
wpctl status
```

and then

```
wpctl set-default 53
```

This is currently disabled since it breaks the arrow key navigation functionality in pi-subagents.

### In this repo

* `ask-user/` - letting the agent ask structured multiple-choice questions.
* `background-terminals/` - background terminals (`bg_start`, `bg_status`, `bg_watch`, `bg_list`, `bg_kill`, and `/ps`).
* `btw.ts` - `/btw` side-chat popover without cluttering the main thread.
* `cat/` - displays a random cat image in the transcript.
* `clipboard-image.ts` - allowing pasting images.
* `control.ts` - inter-session control sockets (`--session-control`, `send_to_session`).
* `cwd-and-fish/` - a `/cd` command and better `fish` integration.
* `effort/` - automatic effort setting, with session-persistent `/effort` pins.
* `herdr-agent-state.ts` - reports Pi session state to `herdr`.
* `pixilate/` - adds little pixel characters that roam around.
* `pr-babysit/` - watches a PR's CI and review bots, wakes the agent only on new feedback or failures, and gates pushes until everything working on the pushed head has settled.
* `pr-review/` - installs a GitHub Actions workflow for automatic Pi PR reviews.
* `prompt-history/` - project/global Up/Down prompt recall across saved sessions.
* `recap/` - a `/recap` command, plus an automatic recap after a period of inactivity.
* `todos.ts` - file-based `.pi/todos` manager (`/todos` and `todo` tool).
* `vim.ts` - vim motions.
* `worktree/` - `/worktree` command to create a git worktree and move the session into it.

## Skills

Shared skills live under `~/.agents/skills/` so Pi and other coding agents use one copy:

* `code-style` - code-quality rules plus language-specific references.
* `explain-change` - guided walkthrough of a branch, commit range, or uncommitted diff. Explicit-only: run `/skill:explain-change [scope]` in Pi, `/explain-change` in Claude Code, or `$explain-change` in Codex.
* `grilling` - resolve material decisions before planning or implementing a large feature.
* `no-slop-ts` - deterministic changed-line checks for TypeScript and JavaScript.
* `no-sloppy` - deterministic changed-line checks for Python.
* `okf` - read and maintain Open Knowledge Format bundles.
* `unattended-run` - verified, scoped work while the user is away.
* `unslop` - remove mannered AI prose from substantial replies and documents.
* `verify-real-surface` - prove behavior through the UI, CLI, or API people use.
* `wait-what` - explicit-only re-explanation in plain language.
* `writing-for-agents` - write lean, predictable skills and agent instructions.

Pi and Claude Code only (needs the `critic` subagent):

* `design-doc` - write design documents and run the `critic` review loop. Lives under `~/.pi/agent/skills/` with `.claude/skills/design-doc` linked to it.

Codex skips symlinked `SKILL.md` files, which is how `stow --no-folding` installs these, so `.codex/skills/` links each skill's whole directory. Add a link there for each new shared skill Codex should see. Codex also ignores `disable-model-invocation`; explicit-only skills need `allow_implicit_invocation: false` in `agents/openai.yaml` too. `experiment-loop` has no Codex link because it needs Pi's background terminals.

`critic` is defined twice, in `.pi/agent/agents/critic.md` for Pi and `.claude/agents/critic.md` for Claude Code, because their frontmatter differs. When you change its instructions, copy the change to the other file.

Pi-specific skills live under `~/.pi/agent/skills/`:

* `experiment-loop` - bounded, reproducible empirical research using Pi background terminals.
* `pr-babysit` - babysit a PR with the `pr-babysit` extension: fix feedback locally as it arrives and push once the PR settles.

## Effort and retries

`/effort high` pins the requested level across turns, model changes, and session resumes. `/effort auto` releases it and restores the low baseline. The notification reports the effective level because models can clamp unsupported requests. Specialists with their own `thinking:` setting should exclude the `effort` extension; `critic` does this to keep its high setting.

Pi retries a failed request at most twice, with provider-level retries disabled. After those attempts, switch with `/model` or retry when ready. Automatic provider fallback needs an explicit preferred order. Completed tool results remain part of the session; inspect uncertain side effects before repeating a command.

## Scrolling and prompt history

Start Pi with `pi --tui-mode fullscreen` (or choose fullscreen in `/settings`). `Ctrl+U` and `Ctrl+D` scroll the transcript by half a page; `End` returns to live output. tmux passes `Ctrl+U` through in alternate-screen apps and keeps its shell scrollback binding elsewhere. To avoid printing the transcript when fullscreen Pi exits, set `"fullscreenExitOutput": "resume-hint"` in `settings.json`.

`promptHistoryScope` in the existing `~/.pi/agent/settings.json` controls Up/Down prompt recall: `"project"` (default) reads saved sessions for the same working directory, `"global"` reads all projects, and `"session"` keeps Pi's session-only behavior. Trusted `.pi/settings.json` files can override it. Run `/reload` after changing it. History uses Pi's 100-entry editor limit, adds current-session prompts last, and works with both the Vim editor's insert mode and `/novim`. It reads saved user-message text, not a separate raw-input log, so expanded templates can appear in recalled prompts. No history is added to model context until submitted.

## Recaps

`/recap` asks the current model for three bullets: what the session is working on, what is done, and what is next. The recap appears in the transcript as a custom entry, so it never enters the model's context.

`recapIdleMinutes` in `~/.pi/agent/settings.json` (5 here) also writes one automatically, once the agent has finished and the terminal has seen no keypresses for that many minutes, so it is waiting when you return. Each idle stretch gets at most one recap, sessions with fewer than three prompts are skipped, and starting a new run cancels a recap in progress. Set it to `0` or remove it to turn automatic recaps off; trusted `.pi/settings.json` files can override it. Run `/reload` after changing it.

## Config checks

From `.pi/agent/extensions`, run `bun install --ignore-scripts` and `bun run check`. This checks types and exercises `/effort` through Pi sessions, fish output delivery, PR review installation, prompt history, recaps, PR babysitting, and `/cat` against pi-ai's faux provider, without calling a real model provider. The development SDK version matches the Pi version used to verify this config; update it when upgrading Pi.

Each of these extensions has its own directory with an `index.ts` entry point, its tests, and any supporting modules.

Use these small scenarios after changing agent instructions. Check the behavior, not exact wording:

| Request | Expected behavior |
| --- | --- |
| Ask a language syntax question | A direct answer, with a focused lookup if needed |
| Ask why your code fails while learning | Read the current code and explain; leave the edit to you |
| Say you changed the code and ask again | Re-read the affected code and current diff |
| Request a review | Load code-style and report findings without editing |
| Request one clear fix | Implement it and run the relevant checks |
| Rule out a dependency or wrapper | Keep that constraint in the solution |
| Request a UI behavior change | Establish the platform and exercise the requested behavior |
| Request a design document | Draft it and run one critic pass; repeat for material unresolved findings |
| Request a swarm | Read completed prior rounds; the orchestrator alone writes shared papers |

Neovim uses the first available formatter for TypeScript and Python: Prettier then Biome, and Black then Ruff. Agents should use the repository's formatter settings so editor saves and agent edits agree.

## Attributions

* `background-terminals` extension from [davis7dotsh/my-pi-setup](https://github.com/davis7dotsh/my-pi-setup/tree/main/extensions/background-terminals).
* `clipboard-image` extension from [samfoy/pi-essentials](https://github.com/samfoy/pi-essentials/blob/master/src/clipboard-image.ts).
* `vim` extension from [annapurna-himal/pi-vim-editor](https://github.com/annapurna-himal/pi-vim-editor/blob/main/index.ts).
* `explain-change` adapted from Delta's skill of the same name.
* `unslop` adapted from [cursor/plugins pstack](https://github.com/cursor/plugins/tree/main/pstack/skills/unslop).
* `grilling`, `wait-what`, and `writing-for-agents` adapted from [mattpocock/skills](https://github.com/mattpocock/skills).
