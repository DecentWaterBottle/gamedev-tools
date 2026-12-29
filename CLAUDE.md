# gamedev-tools

A series of free, open-source browser tools for game developers, built by Jack Carter.
Live at https://tools.jackcarter.dev — each tool at its own path (e.g. `/weapon-lab`), with a hub page at the root.
Each tool is also published as its own Claude artifact.

The brand name is not decided yet. It lives in ONE place (`packages/ui/src/brand.ts`) — never hard-code it anywhere else.

## Stack

- Node 24 LTS, pnpm workspaces (no Turborepo until builds are actually slow)
- TypeScript (strict), React, Vite
- Zod for data schemas
- Vitest for unit tests; Playwright later for UI tests
- ESLint + Prettier
- Charts: pick per need (uPlot for performance-heavy series, otherwise a lightweight lib); justify any new dependency

## Repo structure

```
packages/
  format/     Shared data format: Zod schemas -> TS types, validation, exported JSON Schema.
              Versioned (formatVersion field) with migrations for old files. Pure, fully tested.
  ui/         Shared design system and React components. brand.ts holds the brand name.
  platform/   Adapters so the same app runs on both targets:
              storage (save/load), export (download vs copy/file-input), ai (optional).
              Two implementations: `web` (tools.jackcarter.dev) and `artifact` (Claude artifact).
apps/
  hub/        Landing page listing all tools.
  weapon-lab/ Tool #1 (first to build).
  <tool>/     One folder per tool. Tool-specific maths lives in the app as pure, tested modules.
```

## Tool catalogue

The tool list, groups (data tools that share `packages/format` vs standalone tools), each tool's v1 scope, targets and build order live in a local-only file:

@docs/private/ROADMAP.md

`docs/private/` is excluded from git (via `.git/info/exclude`). Never commit anything under it, and never copy its contents into committed files, READMEs, commit messages or PR descriptions beyond what the tool being built needs.

## Build targets

1. **Web** — GitHub Pages, one site, custom domain `tools.jackcarter.dev`.
   - Each app builds with Vite `base` set to `/<tool-name>/`; hub builds to `/`.
   - A CI step assembles all app outputs into one `dist/` and deploys it with the official Pages actions (`actions/upload-pages-artifact` + `actions/deploy-pages`).
   - The custom domain is set in the repo's Pages settings, not via a `CNAME` file (Actions-based deploys ignore it).
   - Add a `404.html` at the site root that links back to the hub.
2. **Artifact** — each app also builds to a self-contained single HTML file (vite-plugin-singlefile) for publishing as a Claude artifact. Artifact sandbox rules:
   - No network requests to other hosts (everything bundled).
   - Plain page-initiated downloads are blocked: export via the artifact `downloads` capability, with a Copy button as fallback; import via file input / drag-and-drop.
   - AI features (e.g. `lore-assistant`) use the artifact `sample` capability, which runs on the viewer's own Claude account. On the web target, AI features use a bring-your-own API key or are hidden.
   - No alert/confirm/prompt, no service workers, no window.open. Build dialogs into the UI.
   - localStorage may be missing or throw: always try/catch.
   - All of this goes through `packages/platform` so app code doesn't branch on target.

## CI (GitHub Actions)

- On PR: install, lint, typecheck, test, build all apps.
- On push to `main`: same, then deploy the assembled site to GitHub Pages.

## Workflow

- Never commit directly to `main`. Work on a feature branch, open a PR, Jack reviews and merges.
- Small, focused PRs (one feature or one step each).
- Conventional commits (`feat(weapon-lab): ...`, `fix(format): ...`, `chore: ...`).
- Commits use Jack's own git identity. Don't add AI co-author trailers unless Jack asks.
- Ask before deleting, renaming or moving existing files, or before adding a significant dependency.

## Principles

- Ship v1 with the core first, then iterate in public. Depth is welcome — scope creep before v1 is not.
- Simulation/balance maths is pure TypeScript with unit tests. UI never contains business logic.
- Any change to `packages/format` that affects saved files needs a formatVersion bump and a migration.
- MIT licence. Only add code and dependencies that are MIT-compatible.
- Each tool's single-file build also ships as an offline download on GitHub Releases (see Distribution in the roadmap).

## Status

- [x] Tool catalogue drafted (`docs/private/ROADMAP.md`) — refine each tool's scope before building it
- [x] Shared format v0 (project file, items, weapons, damage model, armour classes, units) in `packages/format`
- [x] Scaffold monorepo + CI + Pages deploy
- [x] Weapon lab v1: damage model, falloff curves, armour, TTK/shots-to-kill charts across range, JSON export
- [x] Scope cutter v1: feature list with a cut line, ship date, target date, JSON import/export
- [x] Loot tables v1: weighted and nested tables, exact odds, crate opening, item list shared with Weapon Lab, JSON import/export
- [x] Economy Simulator v1: prices by when players can afford things, unlocks, player types, counted in hours or games, items shared with Loot Tables and Weapon Lab, JSON import/export
