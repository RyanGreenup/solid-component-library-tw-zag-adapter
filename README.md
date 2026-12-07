# Zag Framework Adapter

Experimental Solid 2 adapter for Zag's framework-free state machines, with
example components and a Storybook showcase. APIs can change.

## Quick start

Install Node.js 26 or newer and pnpm 12.11.2, then run from the repository root:

```sh
pnpm install
pnpm --dir apps/storybook/web run storybook
```

Open <http://localhost:6006> for the component showcase.

## Packages

- `apps/zag-framework-adapter/lib` is the Solid 2 adapter over Zag's
  `VanillaMachine` (`createZag`), with the eleven-clause contract that both it
  and the official `@zag-js/solid` adapter are held to. Start at its README.
- `apps/zag-framework-adapter/dialog` is a modal dialog built on that adapter:
  `@zag-js/dialog` behind `createZag`, with `createPresence` for its exit
  animation. Its parts are styled with Tailwind classes over the tokens of
  `packages/design-system`. It exports its source and has no build step. Start
  at its README.
- `apps/zag-framework-adapter/button` is the design system's button, and
  `apps/zag-framework-adapter/scroll-area` is `@zag-js/scroll-area` behind
  `createZag`. The dialog is built from both. See their READMEs.
- `apps/zag-framework-adapter/accordion` is `@zag-js/accordion` behind
  `createZag`, with a `@zag-js/collapsible` per item for the panel's motion,
  vendored from nov-14. Start at its README.
- `apps/zag-framework-adapter/kbd` draws keyboard keys (`Kbd`) and chords
  (`KbdGroup`) with the design system's tokens. It has no machine and is
  vendored from nov-14. Start at its README.
- `apps/zag-framework-adapter/datatable` is a virtualized data table (sorting,
  fuzzy search, column filters, CSV export), vendored from nov-14. Its parts are
  the adapter's own: `popover` and `number-input` (`@zag-js/popover` and
  `@zag-js/number-input` behind `createZag`), `input` and `button`. It reaches
  TanStack Table and TanStack Virtual through `packages/tanstack-solid`.
- `apps/zag-framework-adapter/flamechart` is a flame graph: the `FlameChart`
  canvas of `packages/echarts` composed with the adapter's `datatable`,
  `input-group`, `segment-group`, `select`, `checkbox`, `menu`, `dialog`,
  `textarea`, `badge`, `separator` and `button`. It has a top table, a search, a
  sandwich view and diff profiles. Start at its README.
- `packages/codemirror-editor` is a headless CodeMirror 6 editor for Solid 2,
  vendored from nov-14 with `packages/codemirror-config` (Markdown, Vim, gutters
  and a theme read from `--cm-*` variables) and `packages/codemirror-org-mode`
  (Org-style outline folding and subtree moves on Markdown headings). They
  export their source and have no build step.
- `apps/zag-framework-adapter/cli` exposes the `zag-framework-adapter-cli`
  command and depends on `@ryangreenup/zag-framework-adapter-lib` via
  `workspace:*`.
- `apps/zag-framework-adapter-rs` is a Cargo workspace with the
  `zag_framework_adapter` library crate, a thin `cli` crate (clap, with shell
  completions) and `workspace_checks`, whose tests enforce the workspace rules.
  Its `package.json` wraps `cargo` and `just` so the root `build`, `lint`,
  `check-types`, `test`, `format` and `fix` tasks include it. `lint` and `test`
  need `just`, `cargo-nextest` and `cargo-deny`, which `mise.toml` lists; see
  its README.
- `packages/design-system` is the Tailwind CSS v4 design system: `base.css`, the
  token contract, and the themes that fill it. It is CSS only. See its README.
- `packages/diagram` draws a graph laid out by ELK as SVG, with pan and zoom,
  for Solid 2. Its core (layout, flattening, edge routing) has no Solid imports.
  See its README.
- `packages/architecture` describes a system once, as a Zod-validated document,
  and draws views of it as architecture documents on `packages/diagram`. See its
  README.
- `packages/oxlint-config` provides shared oxlint and oxfmt config consumed by
  both packages. Its `generate-artifacts` task writes the recommended-rule JSON
  under `src/generated/`, which is gitignored; `build`, `lint`, `test` and
  `check-types` depend on that task.
- `packages/typescript_config` provides shared strict TypeScript presets. See
  its README for Node, CommonJS, Next.js, Solid/Vite, and Strapi usage.

## Rust example

```sh
pnpm exec turbo run build --filter=@ryangreenup/zag-framework-adapter-rs
./apps/zag-framework-adapter-rs/target/release/zag-framework-adapter add 2 3
```

Turbo hashes only the crates' sources, the Cargo manifests, `Cargo.lock` and
`rust-toolchain.toml`, and caches only the release binary; `target/` is cargo's
own incremental cache. A pre-commit hook runs `cargo fmt` when `.rs` files in
this workspace are staged. Delete the directory and its line in
`pnpm-workspace.yaml` if you do not need it.

The shared presets inherit `@tsconfig/strictest` and require erasable syntax,
type-only imports, and explicit exported declaration types. TypeScript checks
without emitting; `tsdown` emits JavaScript and declarations using the `tsgo`
generator. The Strapi preset keeps its independent CommonJS build settings.

## Commands

```sh
pnpm install
pnpm run build
pnpm run test
pnpm run check
pnpm --dir apps/zag-framework-adapter/cli run cli -- World
```

`check` validates package scripts, the lockfile and catalog versions, then runs
build, lint, type checks, unit tests, and the CLI end-to-end tests without
running source-writing `format` or `fix` tasks. Dependency boundaries are
checked last, because they resolve built and generated files. Run
`pnpm run format` and `pnpm run fix` explicitly to apply changes before
checking. Run `pnpm run test:e2e` to build the CLI and its dependencies before
testing the built executable.

Run `pnpm run deps:cruise` to check dependency boundaries on their own. It runs
dependency-cruiser in each workspace package with a `tsconfig.json`, using the
shared `.dependency-cruiser.cjs` rules.

Turbo caches `test:coverage` output under each package's `coverage/` directory.
Lint tasks also track the workspace `.gitignore`; the shared ESLint package
tracks workspace manifests and Turbo configs because its Turbo rule reads them.

## Storybook

[`apps/storybook/web`](apps/storybook/web/README.md) uses Solid 2, Vite, and
Tailwind CSS. To build Storybook or run its browser tests:

```sh
pnpm --dir apps/storybook/web run build-storybook
pnpm --dir apps/storybook/web exec playwright install chromium
pnpm --dir apps/storybook/web exec vitest run --project storybook
```

## Terminal UI example

`apps/tui/app` runs the SolidJS/OpenTUI list example, `apps/tui/ui` provides the
component kit and themes, and `apps/tui/lib` owns the list model in Rust through
N-API bindings. Install Bun, Rust/Cargo, and a native linker toolchain before
building or checking these packages. `pnpm install` installs Lefthook hooks when
Git is initialized. If you initialize Git later, run `pnpm run prepare` to
install the hooks.

```sh
pnpm exec turbo run build --filter=@ryangreenup/opentui-template-app...
pnpm --dir apps/tui/app run start
```

Build through Turbo so the native backend and component kit are ready, then run
the app directly so it owns the terminal. Use `j`/`k` or arrow keys to move,
Enter to choose, `t` to cycle themes, and `q` to quit. To supply your own items
or run the compiled executable:

```sh
pnpm --dir apps/tui/app run start first second third
./apps/tui/app/dist/rust-example first second third
```

The root build/check tasks include all three TUI packages. Keep the TUI's named
catalogs: its Solid runtime must match its JSX compiler. Delete `apps/tui/` and
run `pnpm install` if you do not need the terminal example or Rust toolchain.

## Shell completions

Automatic CLI setup is off by default. To opt in, add this to `mise.local.toml`
in the repository root:

```toml
[vars]
cli_auto_setup = true
```

On entry, mise builds the CLI, links it with `bun link`, and loads completions
for fish, bash, or zsh.

## License

Original project code is [MIT licensed](LICENSE). See the
[third-party notices](THIRD_PARTY_NOTICES.md) for upstream terms and material
whose redistribution terms are unverified.
