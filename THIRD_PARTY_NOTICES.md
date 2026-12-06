# Third-party notices

## MIT notices

| Material                                                                                                                | Upstream copyright notice    |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `apps/tui/ui` code and themes adapted from [OpenCode](https://github.com/anomalyco/opencode)                            | Copyright (c) 2025 opencode  |
| `packages/design-system/themes/shadcn.css` neutral tokens from [shadcn/ui](https://github.com/shadcn-ui/ui)             | Copyright (c) 2023 shadcn    |
| `apps/zag-framework-adapter/table` parts and classes from [shadcn/ui](https://github.com/shadcn-ui/ui)                  | Copyright (c) 2023 shadcn    |
| `apps/storybook/web/src/stories` starter examples and assets from [Storybook](https://github.com/storybookjs/storybook) | Copyright (c) 2024 Storybook |

The [MIT license text](LICENSE) applies to the material above with its
respective upstream copyright notice. The N-API for Rust template retains its
original [license](apps/tui/lib/LICENSE).

## Sources whose redistribution terms are unverified

The root license does not grant rights to third-party material beyond those
available from its rights holders.

- [`packages/echarts`](packages/echarts/README.md#origin) copies
  `@rs/ui-echarts`, which in turn adapts `@rs/echarts`. Apache ECharts is a
  dependency, not the source of the wrapper's license.
- The [John Holland theme](packages/design-system/themes/john-holland.css) uses
  tokens from `@moworks/john-holland-design`. The
  [Strapi theme](packages/design-system/themes/strapi.css) uses values from
  Strapi admin snapshots. The Chakra and Outlook themes reference Chakra UI and
  Fluent 2 palettes, respectively.
