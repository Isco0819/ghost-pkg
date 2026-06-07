# ghost-pkg

Scan your JS/TS codebase for **ghost packages** — imports that don't exist on the npm registry.

Useful for catching typos, removed packages, and dependency drift before they become runtime surprises.

## Install & run

```bash
# one-off via npx
npx ghost-pkg [dir]

# or install globally
npm install -g ghost-pkg
ghost-pkg [dir]
```

## Usage

```
ghost-pkg [options] [dir]

Arguments:
  dir                  directory to scan (default: ".")

Options:
  -c, --concurrency n  parallel registry requests (default: 10)
  -V, --version        output the version number
  -h, --help           display help
```

## Example

```
$ ghost-pkg ./src

Scanning: ./src
Found 5 unique package(s). Checking registry…

Scanned 12 file(s) — 5 unique package(s)

  ✓  react
  ✓  chalk
  ✗  reakt  —  NOT found on npm (ghost package)
       did you mean: react, recat, preact, react-dom, react-is?
  ✓  commander
  ✓  p-limit

  1 ghost package(s) detected.
```

Exit code is **1** when any ghost is found, **0** otherwise — CI-friendly.

## What it scans

- Files: `**/*.{js,ts,jsx,tsx}` (skips `node_modules`, `dist`, `build`, `.next`)
- Import forms detected:
  - `import x from 'pkg'`
  - `import { x } from 'pkg'`
  - `export * from 'pkg'`
  - `import('pkg')` (dynamic)
  - `require('pkg')`
  - `import 'pkg'` (side-effect)
- Scoped packages (`@scope/name`) and subpaths (`pkg/sub`) handled correctly
- Node built-ins (`fs`, `path`, etc.) automatically excluded

## How it works

1. **Glob** — finds all JS/TS/JSX/TSX files
2. **Regex** — extracts bare module specifiers from static imports, dynamic imports, and require calls
3. **Registry** — batch-checks `registry.npmjs.org/:pkg` in parallel (p-limit concurrency 10)
4. **Did-you-mean** — for each ghost, searches npm and ranks results by Levenshtein distance; shows top 5

## Development

```bash
npm test       # 16 unit tests (Node built-in runner, no extra deps)
node src/index.js .   # run against this repo
```
