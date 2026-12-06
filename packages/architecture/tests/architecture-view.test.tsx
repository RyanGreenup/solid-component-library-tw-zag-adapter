import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { Architecture } from "../src";

import { atlas } from "../examples";
import { ArchitectureView, parseArchitecture } from "../src";

vi.setConfig({ testTimeout: 10_000 });

const parse = (input: unknown): Architecture => {
  const result = parseArchitecture(input);
  if (!result.success) {
    throw result.error;
  }
  return result.data;
};

const ATLAS = parse(atlas);

const nodeGroup = (container: HTMLElement, id: string): Element => {
  const group = container.querySelector(
    `[data-node-id="${id}"], [data-group-id="${id}"]`,
  );
  if (group === null) {
    throw new Error(`"${id}" is not drawn yet`);
  }
  return group;
};

describe("architecture view", () => {
  it("draws the header and sections from the document", async () => {
    const view = render(() => <ArchitectureView architecture={ATLAS} />);
    const descriptions = await view.findByRole("region", {
      name: "System description",
    });

    expect(view.getByRole("heading", { level: 1 }).textContent).toBe(
      "Atlas v3.0 — Recommendation & Experimentation Platform",
    );
    expect(view.getByRole("region", { name: "Goals" }).textContent).toContain(
      "Safe experimentation",
    );
    expect(
      [...descriptions.querySelectorAll("h3")].map((h) => h.textContent),
    ).toStrictEqual([
      "API Gateway / Edge Router",
      "Recommendation Service",
      "Refresh & Sync Pipeline",
      "Redis",
    ]);
  });

  it("draws nodes, lanes and relationships in the visual grammar", async () => {
    const { container } = render(() => (
      <ArchitectureView architecture={ATLAS} />
    ));
    await vi.waitFor(() => {
      expect(nodeGroup(container, "gateway").textContent).toContain(
        "1API Gateway / Edge Router",
      );
    });
    const service = nodeGroup(
      container,
      "recommendations",
    ).querySelector<SVGGElement>("[data-kind]");

    expect(service?.dataset["kind"]).toBe("service");
    expect(
      container
        .querySelector('[data-relationship="ingest-process"] path')
        ?.getAttribute("stroke-dasharray"),
    ).toBe("5 4");
    expect(container.querySelectorAll('[data-region="lane"]')).toHaveLength(6);
  });

  it("switches views without changing the document", async () => {
    const [viewId, setViewId] = createSignal("overview");
    const { container } = render(() => (
      <ArchitectureView architecture={ATLAS} viewId={viewId()} />
    ));
    await vi.waitFor(() => {
      expect(container.querySelectorAll('[data-region="lane"]')).toHaveLength(
        6,
      );
    });

    setViewId("data-flow");

    await vi.waitFor(() => {
      expect(container.querySelectorAll('[data-region="lane"]')).toHaveLength(
        0,
      );
      expect(nodeGroup(container, "feeds")).toBeDefined();
    });
  });
});
