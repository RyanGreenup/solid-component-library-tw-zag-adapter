# @ryangreenup/tanstack-solid

Solid 2 adapters for TanStack Table and TanStack Virtual, until the official
adapters support Solid 2. They bind the framework-free `@tanstack/table-core`
and `@tanstack/virtual-core` to Solid's reactivity.

- `@ryangreenup/tanstack-solid/table`: `createTable`, `FlexRender` and
  `flexRender`, and everything `@tanstack/table-core` exports.
- `@ryangreenup/tanstack-solid/virtual`: `createVirtualizer`, and everything
  `@tanstack/virtual-core` exports.

The datatable (`apps/zag-framework-adapter/datatable`) is the one consumer.

## Origin

Vendored unchanged from `@rs/tanstack-solid` in the nov-14 component library.
Like the other workspace packages here, it exports its source and has no build
step.

## Scripts

- `pnpm run test`: run the browser tests with Vitest
- `pnpm run check-types`: check TypeScript
- `pnpm run lint`: run type-aware linting and check formatting
