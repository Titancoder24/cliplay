# AIV — AI Viewer

## Project Overview
A lightweight CLI tool that provides a live visual preview for any AI coding
agent. It watches project files, starts the appropriate dev server, and shows
a browser preview with a status overlay.

## Architecture
- TypeScript, compiled with esbuild to a single CJS bundle
- No runtime framework (no React, no Express)
- Minimal dependencies: chokidar, ws, mri
- Target: Node.js 18+

## Code Style
- Strict TypeScript (strict: true, no any)
- Functional where possible, classes only for adapters
- Error handling: never throw unhandled — always catch and log
- Every public function has JSDoc comments
- Max file length: 300 lines (split if longer)

## Testing
- Vitest for unit and integration tests
- Playwright for E2E tests
- Every module has a corresponding test file
- Test fixtures in test/fixtures/

## Key Constraints
- Total bundle size under 500kb (excluding node_modules)
- Startup time under 200ms to first terminal output
- File change to overlay update under 50ms
- Zero config required — must work with just `npx aiv`
- Cross-platform: macOS, Linux, Windows (including WSL)

## Build Commands
- `npm run build` — Compile TypeScript with esbuild
- `npm run dev` — Watch mode for development
- `npm run test` — Run all tests
- `npm run test:unit` — Run unit tests only
- `npm run test:integration` — Run integration tests
- `npm run test:e2e` — Run E2E tests with Playwright
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript type checking

## Development Flow
1. Make changes to src/
2. Run `npm run dev` to auto-compile
3. Test manually with `node dist/cli.js` in a test project
4. Run `npm test` before committing
5. All PRs must pass CI (lint + typecheck + test)
