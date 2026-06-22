# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
# Development
pnpm dev                    # Electron dev mode with HMR
pnpm dev:web                # Web-only dev server (Vite)

# Build
pnpm build:desktop          # Full desktop build (typecheck + relay + CLI + electron-vite)
pnpm build:cli              # CLI only
pnpm build:relay            # Relay server only

# Type checking
pnpm typecheck              # All processes (uses tsgo — fast)
pnpm typecheck:tsc          # Same via vanilla tsc (slower fallback)

# Lint & format
pnpm lint                   # oxlint + switch-exhaustiveness + localization checks
pnpm format                 # oxfmt formatter

# Tests — unit/integration (Vitest)
pnpm test                                           # all
pnpm vitest run --config config/vitest.config.ts src/path/to/file.test.ts   # single file
pnpm vitest run --config config/vitest.config.ts -t "pattern"               # by name

# Tests — E2E (Playwright)
pnpm test:e2e                                                      # all, headless
pnpm test:e2e:headful                                              # with visible window
SKIP_BUILD=1 pnpm test:e2e                                        # skip rebuild
npx playwright test --config tests/playwright.config.ts tests/e2e/some.spec.ts  # single spec
```

## Architecture

Orca is a multi-process Electron app for orchestrating AI coding agents across isolated git worktrees.

### Process layout

```
src/main/       Electron main process — IPC, PTY, git, SSH, SQLite, agent lifecycle
src/preload/    contextBridge — secure IPC surface exposed to the renderer
src/renderer/   React SPA — Zustand store, xterm.js terminals, Monaco editor, shadcn/ui
src/shared/     Types, protocols, utilities shared across all processes (largest layer)
src/relay/      WebSocket relay bridging desktop ↔ mobile/web clients
src/cli/        `orca` CLI for scripting worktrees, terminals, and browser from the shell
mobile/         React Native companion app (pairs via relay)
```

The **daemon** (`src/main/daemon/daemon-entry.ts`) is a forked child of the main process for long-running background work. The **computer-use sidecar** and **STT worker** are additional worker processes launched from main.

### Key subsystems in `src/main/`

Each agent kind (Claude Code, Codex, OpenCode, Pi, Grok, etc.) has its own subdirectory handling auth, process spawning, and CLI integration. Beyond agents:

- **Worktrees** — `repo-worktrees.ts`, `local-worktree-filesystem.ts` — isolated git worktrees per agent with full lifecycle management
- **Terminal** — `terminal-*` files + `src/shared/terminal-*` — node-pty PTY sessions, piped to xterm.js WebGL renderer in the UI
- **Git** — `src/main/git/` + `src/shared/git-*` — diff, staging, commit, branch, PR generation
- **SSH** — `src/main/ssh/` — remote worktrees with auto-reconnect and port forwarding
- **Browser** — `src/main/browser/` — embedded Chromium with Design Mode for click-to-inspect
- **Computer use** — `src/main/computer/` + `native/computer-use-{linux,macos,windows}/` — native binaries for desktop agent control
- **Integrations** — `src/main/github/`, `gitlab/`, `linear/`, `jira/` — browse issues and PRs in-app

### Renderer (`src/renderer/src/`)

Components are organized by domain under `components/` (agent, browser-pane, floating-terminal, editor, dashboard, github, gitlab, linear, etc.). State lives in Zustand slices under `store/`. The `ui/` subfolder contains shadcn primitives — don't add raw HTML equivalents when a primitive already exists.

### `src/shared/`

The largest directory (~457 files). Anything needed by more than one process lives here: agent-detection logic, worktree types, terminal protocols, SSH types, integration schemas, telemetry event definitions, and i18n catalog utilities.

### Config

All build config is under `config/`: per-process tsconfigs, `vitest.config.ts`, `electron-builder.config.cjs`, oxlint rule files, and ~50 build/CI scripts. The root `tsconfig.json` is a project-references umbrella pointing to the per-process configs.
