# Pavlov releases

## 0.9.0 · Momentum

First public preview for Codex. Apache-2.0.

Pavlov suggests one copyable prompt at the end of a work reply. Momentum helps decide when to explore, settle a choice, build, refine, finish or launch. It recognizes repeated analysis by the user or by Pavlov itself. A separate investigation should change the choice or protect against material risk.

For example, after two rounds comparing export formats, the next prompt can be “Make PNG the default. Keep SVG under More formats and remember the last explicit choice for this document.” During release preparation, the focus moves to delivery and adoption.

- **Adaptive pacing** uses recent folder signals, with explicit instructions taking priority. Ask `Pavlov, momentum` or `Pavlov, ritmo` for estimates.
- **Discovery can wait** through a repeated review, explicit caution, uncertainty, finishing or launch. The next eligible opportunity remains available.
- **Local installation** uses `node install.cjs`. Codex still requires individual hook review. The installer checks the cached runtime and refuses a conflicting marketplace path.
- **Existing profiles** use the same local memory file. No account migration or history import is required. `PAVLOV_MOMENTUM=off` pauses adaptive routing.

[Install in English](README.md) · [Instalar em português](README.pt-BR.md) · [Data controls](SECURITY.md)

### Distribution

Use `pavlov-0.9.0.zip` and its matching `pavlov-0.9.0.zip.sha256`. Extract the ZIP before running the installer. Compare the digest using `Get-FileHash .\pavlov-0.9.0.zip -Algorithm SHA256` in PowerShell, `sha256sum -c pavlov-0.9.0.zip.sha256` on Linux or `shasum -a 256 -c pavlov-0.9.0.zip.sha256` on macOS. GitHub's automatically generated source archives can have different bytes.

### Known limits

The hook adds guidance to the current turn. It cannot guarantee the final wording, observe Tab acceptance, alter native inline predictions or monitor work between turns. Folder-level learning is heuristic. The built-in direct conflict warnings focus on Portuguese. A Windows install and offline routing checks cover the release path. No model quality benchmark is claimed.

## Earlier prototypes

| Version | Capability carried into the preview |
| --- | --- |
| 0.8 | Early warnings when a new direction conflicts with an explicit goal |
| 0.7 | A fixed catalog of technical patterns usable across projects, with per-folder isolation |
| 0.6 | Recall of blocked ideas when a verified prerequisite becomes true |
| 0.5 | Scheduled discovery of less accepted or underrepresented categories |
| 0.4 | Local learning from estimated acceptance, adaptation and topic changes |
| 0.3 | One suggestion for each eligible work reply |
| 0.2 | Personalization, prompt controls and [evaluation fixtures](docs/history/VALIDACAO-02.md) |
| 0.1 | Local plugin, automatic hook and [initial scenarios](docs/history/VALIDACAO.md) |
