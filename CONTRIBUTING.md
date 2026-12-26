# Contributing to Pavlov

Use a maintained Node.js release, preferably 22 or 24, and Git. There are no npm dependencies or build step. The [runtime](plugins/pavlov/hooks) is plain CommonJS. The [skill](plugins/pavlov/skills/pavlov/SKILL.md) and hook guidance should agree about when to speak, how to respect scope and where to stop.

## Local checks

```sh
npm test
npm run evaluate
npm run demo
npm run release:check
```

The test suite uses synthetic events. The evaluation replays the 16 original scenarios at the routing boundary. The demo prints Momentum decisions. None of these commands should require a model account. The release check uses Git's file inventory. Stage new files before running it.

With a compatible Codex CLI on PATH, `npm run test:install` creates a temporary Codex profile, installs twice and invokes both cached hooks on synthetic events. It does not approve hooks or open a model turn. `npm run doctor` inspects the active profile separately.

**Optional account usage** applies to `npm run test:live`, `npm run test:self`, `npm run test:profiles` and `npm run test:quality`. These can send scenarios and code samples to Codex. Review the [evaluation guide](docs/guia.md) first. They are excluded from CI.

## Changes

- Include a focused regression scenario for a behavior change. Cover Portuguese and English when a rule is language-sensitive.
- Keep hook work bounded. No background service, network calls or automatic execution of a suggested prompt.
- Keep folder text out of cross-project guidance. Use fixed vocabulary for catalog entries. Describe any new stored field and retention in [SECURITY.md](SECURITY.md).
- Use synthetic examples only. Keep real projects, Codex state and memory files out of commits.

## Building a release

Update the package and plugin versions together, review the changelog and run the local checks. Commit the reviewed files. From a clean checkout, run `npm run bundle` to build a ZIP and SHA-256 file from the current commit in `dist/`. Extract into a fresh directory, confirm the hidden marketplace is present and run `node scripts/check-install.cjs` there. Tag the verified commit with the package version prefixed by `v`. The scripts never push, publish or register a remote.
