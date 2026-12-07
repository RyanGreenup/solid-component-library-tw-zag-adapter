/**
 * Server rendering. On the server nothing starts a machine: `createZag`
 * builds it, never commits props, and serves every read from the live props
 * (the `built` state in `src/vanilla.ts`). The markup must show the state the
 * props describe, and nothing may throw.
 */
import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import { ButtonPart } from "../src/index.js";
import { Accordion } from "./fixtures/accordion.js";
import { Toggle } from "./fixtures/toggle.js";

vi.setConfig({ testTimeout: 5000 });

describe("server rendering", () => {
  it("renders a button part with its merged props", () => {
    expect.hasAssertions();

    const html = renderToString(() => (
      <ButtonPart
        defaults={{ "data-slot": "part" }}
        machineProps={() => ({ id: "machine-id" })}
      >
        Open
      </ButtonPart>
    ));

    expect(html).toContain('type="button"');
    expect(html).toContain('data-slot="part"');
    expect(html).toContain('id="machine-id"');
    expect(html).toContain("Open");
  });

  it("renders a toggle in the state its props describe", () => {
    expect.hasAssertions();

    const html = renderToString(() => <Toggle defaultPressed>Bold</Toggle>);

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Bold");
  });

  it("renders an accordion with its default item open", () => {
    expect.hasAssertions();

    const html = renderToString(() => (
      <Accordion
        defaultValue={["two"]}
        items={["one", "two"]}
        itemTitle={(item) => `Title ${item}`}
        itemValue={(item) => item}
      >
        {(item) => <p>Body {item}</p>}
      </Accordion>
    ));

    expect(html.match(/aria-expanded="(?<open>true|false)"/gu)).toStrictEqual([
      'aria-expanded="false"',
      'aria-expanded="true"',
    ]);
  });
});
