# Security and privacy

Pavlov runs local Node.js commands on **UserPromptSubmit** and **Stop**. Hook trust can apply to other projects in the same Codex profile. Inspect [both commands](plugins/pavlov/hooks/hooks.json) and the [hook source](plugins/pavlov/hooks) before enabling them. Disable both hooks in `/hooks` to prevent the commands from starting.

## What the hooks see

Codex gives the plugin the submitted prompt, the last assistant message on completion, working directory and event identifiers. The hooks read those events in memory. They do not scan your repository, open past transcripts, call a network service, request another model turn or execute the proposed prompt. The installer and diagnostic use the local Codex CLI. Optional live evaluations send test scenarios through your Codex account.

Pavlov adds instructions and selected context to the current Codex conversation. **Codex processes this content under your normal account and client settings.** Local storage does not make the chat offline. Your chat history may still include a suggestion or a goal after Pavlov forgets it.

## Local data

The default store is `~/.pavlov/memory-v1.json`. The plugin does not encrypt this file. Anyone with access to it may see information about multiple folders. A digest limits incidental disclosure. It can still reveal a predictable word or path to someone who guesses the input.

| Data | Limit across the profile | Retention |
| --- | --- | --- |
| Pending sessions, derived folder, session and turn IDs, flags and up to 48 salted word fragments stored as digests per suggestion | 200 sessions | Up to 48 hours, usually replaced on the next request |
| Estimated reactions and displayed suggestion categories | 2,000 of each | 30 days |
| Momentum phase, pace, type of work and suggested action categories | 500 records | 30 days |
| Goal IDs and **readable normalized custom goals** of up to 104 characters | 10 per folder, 500 total | 30 days |
| **Readable blocked ideas** of up to 68 characters and prerequisites of up to 112 characters | 8 pairs per folder, 200 total, plus 400 closure records | 30 days |
| Catalog technique IDs, origin digests and dates | 500 observations and 500 cooldowns | 30 days for observations, 7 days for cooldowns |
| Explicitly isolated folder digests | One per isolated folder | Until sharing is enabled for that folder |

Cleanup occurs on subsequent access. Filtering for sensitive information is best effort. Keep secrets out of goals and deferred ideas. The plugin may supply goal labels and idea summaries to Codex as untrusted data in **the same working folder**. Open unrelated repositories in separate working directories. A common parent used as the working directory creates a common profile.

Cross-project suggestions are on by default. A recognized pattern in one folder may select one fixed entry from a [12-item catalog](plugins/pavlov/hooks/pollination.cjs) in another. No source-folder text, filenames, code, identifiers, dates or preferences are inserted into the destination by this mechanism. This is a context boundary inside the plugin. It does not change file permissions, project access or Codex memory settings.

## Control the hooks

Set environment variables in the process that launches Codex. Restart the client after changing them.

| Setting | Effect |
| --- | --- |
| `PAVLOV_MODE=auto` | Default behavior. |
| `PAVLOV_MODE=manual` | Limit suggestions to explicit Pavlov requests. Combine with memory off to disable storage. |
| `PAVLOV_MODE=off` | Make both hooks return immediately. Explicit use of the bundled skill is separate. |
| `PAVLOV_MEMORY=off` | Skip all hook reads and writes to the store. Momentum can still classify the current request. |
| `PAVLOV_MOMENTUM=off` | Pause phase and pace routing. |
| `PAVLOV_GOALS=off` | Pause goal storage and goal checks. |
| `PAVLOV_RETRO=off` | Pause capture and recall of blocked ideas. |
| `PAVLOV_DISCOVERY=off` | Pause periodic discovery. |
| `PAVLOV_POLLINATION=off` | Pause catalog exchange. |

Pausing or uninstalling preserves saved records. Run these commands separately from the Pavlov checkout with the actual project directory. The explicit management tool accesses the file even when the automatic hooks are paused. Status may reveal readable goals.

```sh
node scripts/memory.cjs status "/absolute/project/path"
node scripts/memory.cjs isolate "/absolute/project/path"
node scripts/memory.cjs share "/absolute/project/path"
node scripts/memory.cjs forget "/absolute/project/path"
```

`isolate` removes the folder's catalog contributions and blocks exchange in both directions. `share` allows future observations. `forget` clears the folder's learning, goals, pending ideas and pattern history while keeping a prior isolation choice. To erase the entire profile, close clients using Pavlov and delete only your own `~/.pavlov/memory-v1.json` file. This also clears isolation choices.

## Reporting a problem

Use GitHub's private vulnerability reporting option if enabled. Otherwise ask the maintainer for a private channel in a public issue without disclosing sensitive details. Include the version and a minimal synthetic example. Never attach a real memory file, chat, user directory, access token or Codex configuration.
