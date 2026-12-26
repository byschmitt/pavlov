# Pavlov

**One next prompt for Codex, shaped by the work you just finished.**

<a id="two-chats-one-unfinished-idea"></a>

![Two Codex chats. A poster timelapse is blocked on Monday. On Thursday, a request for thumbnails unlocks the idea and Pavlov suggests it again.](docs/media/pavlov-en.gif)

*20-second simulation · Two chats in the same project with local memory on. The right panel illustrates the poster editor.*

[Português do Brasil](README.pt-BR.md) · [What's new in 0.9](CHANGELOG.md) · [Privacy](SECURITY.md) · [Contributing](CONTRIBUTING.md)

<details>
<summary>Read the two conversations</summary>

### Monday · The idea has to wait

**You** — Could I turn the eight saved versions of this poster into a video of how it came together?

**Codex** — Right now, exporting an older version replaces the one you're editing.

For a poster timelapse, we still need to render each version without changing the open canvas.

### Thursday · A new chat

**You** — Add thumbnails to the version history. I want to see what changed without opening each version.

**Codex** — Done. All eight thumbnails now render offscreen. The open canvas stays untouched.

**Pavlov**
> Now that each version renders offscreen, turn the eight saved versions into a poster timelapse. Put “Export progress video” next to the PNG button.

You only asked for thumbnails. Pavlov remembered what was missing on Monday and brought the idea back in the same reply that made it possible.

</details>

You can send the suggestion, adjust it or move on. **Pavlov never submits or executes its suggestion.** The current Codex model writes it in your language. There is no separate AI request, subscription or API key. The extra context and output do use tokens.

## Install

Use Node.js 18.18+ on the Codex PATH and a Codex CLI with local plugins and command hooks. Check `node -v` and `codex plugin --help` if unsure. No npm dependencies.

1. Clone this repository or unzip the release into a folder you can keep. Preserve the hidden `.agents` and `.codex-plugin` directories.
2. Open a terminal there and run the installer.

   ```sh
   node install.cjs
   ```

3. In the Codex CLI, open `/hooks`. Review **UserPromptSubmit** and **Stop** from `pavlov@pavlov-local` individually. Inspect the [commands](plugins/pavlov/hooks/hooks.json) and [entry point](plugins/pavlov/hooks/submit.cjs) before trusting them. Hooks can run across projects in this Codex profile.
4. Start a new chat in a project's own folder. Work normally. To check activation, run `node scripts/doctor.cjs` from the Pavlov folder.

The installer registers one local marketplace, installs the plugin and checks the cached files against the checkout. Codex handles trust. Pavlov works in the reply itself. Your editor retains control over Tab and inline predictions.

## How it chooses

| What just happened | What Pavlov tries next |
| --- | --- |
| You keep comparing the same approaches | **Momentum** picks a default and a concrete outcome. A separate check needs a decision it could change or a real risk to avoid. |
| You are packaging a release | Close the remaining delivery gap. Hold unrelated discoveries for later. |
| You asked to keep guest access, then asked to require login | Surface the tradeoff before changes. A warning is advisory and respects a change of mind. |
| An idea becomes feasible | Revisit it once the current work supplies the missing prerequisite. |
| You keep accepting similar ideas | Use the preference as a tie-breaker. After four regular suggestions, give an underexplored category a turn when the scope permits. |
| Another project solved a similar problem | Try one of 12 fixed technical patterns, such as idempotent retries. Only the pattern can cross folders. |

Momentum recognizes exploration, definition, building, refinement, finishing and launch. It estimates pace from recent turns and notices repeated reviews, including ones Pavlov suggested. It honors analysis-only requests and keeps safeguards for consequential work. Run `node eval/momentum.cjs` for an offline routing demo.

## In a conversation

| Say | Effect |
| --- | --- |
| `Pavlov, why now?` | Explain the last suggestion. |
| `Pavlov, smaller` or `Pavlov, another direction` | Shrink the scope or change the benefit. |
| `Pavlov, momentum` | Show the estimated phase, pace and suggestion counts for this folder. |
| `Pavlov, memory` or `Pavlov, goals` | Inspect local learning or declared goals. |
| `No Pavlov` | Skip suggestions on this request. |

Pavlov asks for one suggestion on each eligible work reply. Exact-output requests, short acknowledgments and some commands stay quiet. Placement, wording and goal warnings depend on Codex and its client. Routing is heuristic, strongest in Portuguese and English. Built-in conflict rules currently use Portuguese phrases.

## Local memory

Open each project in its own working directory. Projects opened under one parent working directory share that profile. The hooks use `~/.pavlov/memory-v1.json` by default. **Explicit custom goals and short summaries of blocked ideas can contain readable text** and can be passed back to Codex for that folder. Acceptance is estimated from your next message. Pavlov cannot see Tab or clicks.

Set `PAVLOV_MEMORY=off` in the Codex environment before launching it for stateless suggestions. Use `PAVLOV_POLLINATION=off` to pause all pattern sharing or isolate a single folder.

```sh
node scripts/memory.cjs isolate "/absolute/path/to/project"
```

See [data, retention and deletion](SECURITY.md) for all switches and controls. The [detailed guide in Portuguese](docs/guia.md) covers the rules and examples.

## Update, relocate or remove

Update the files in the original folder, using `git pull --ff-only` for a clone with an upstream. Rerun `node install.cjs`, review any changes in `/hooks` and open a new chat. If a marketplace is registered elsewhere, the installer stops. Check `codex plugin marketplace list --json` before removing a registration.

To uninstall, or before moving the folder, remove only Pavlov and its dedicated local marketplace.

```sh
codex plugin remove pavlov@pavlov-local
codex plugin marketplace remove pavlov-local
```

Local memory survives removal. To move, install again from the new location. For manual setup from an unregistered checkout, run `codex plugin marketplace add .` then `codex plugin add pavlov@pavlov-local` and review both hooks.

**No suggestion?** Check `node scripts/doctor.cjs`, the current Codex profile, hook trust, Node's PATH and `PAVLOV_MODE`. A CLI and desktop app using different profiles need separate setup. This release was smoke-tested locally on Windows. The [bundled skill](plugins/pavlov/skills/pavlov/SKILL.md) also supports explicit requests.

[Apache License 2.0](LICENSE)
