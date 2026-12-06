import type { JSX } from "@solidjs/web";

import { createEffect, createSignal } from "solid-js";

import type { Pt } from "./core/geometry";

import { ZOOM } from "./constants";

/** The visible part of the graph: its top-left corner and the zoom factor. */
interface View {
  /** Zoom factor; 1 shows the whole graph. */
  k: number;
  x: number;
  y: number;
}

/** Imperative controls of a `PanZoomSvg`. */
interface PanZoomApi {
  /** Shows the whole graph. */
  fit: () => void;
  /** Goes back to `defaultView`, or to the whole graph without one. */
  reset: () => void;
}

/** Props of `PanZoomSvg`. */
interface PanZoomSvgProps {
  /** Receives the imperative controls once the SVG is mounted. */
  api?: ((api: PanZoomApi) => void) | undefined;
  children: JSX.Element;
  class?: string | undefined;
  /** The view an uncontrolled SVG starts from. */
  defaultView?: View | undefined;
  /** Height of the content, in graph units. */
  height: number;
  maxHeight?: string | undefined;
  onViewChange?: ((view: View) => void) | undefined;
  /** The view, when the parent controls it. */
  view?: View | undefined;
  /** Width of the content, in graph units. */
  width: number;
}

interface Drag {
  from: Pt;
  origin: Pt;
}

interface ViewState {
  reset: () => void;
  setView: (next: View) => void;
  view: () => View;
}

type SvgEvent<TEvent> = TEvent & { currentTarget: SVGSVGElement };

const IDENTITY_VIEW: View = { k: 1, x: 0, y: 0 };

// The view is the parent's when it passes one, and the SVG's own otherwise
function createViewState(props: Readonly<PanZoomSvgProps>): ViewState {
  const [own, setOwn] = createSignal<View>();
  const setView = (next: View): void => {
    setOwn(next);
    props.onViewChange?.(next);
  };
  return {
    reset: () => {
      setView(props.defaultView ?? IDENTITY_VIEW);
    },
    setView,
    view: () => props.view ?? own() ?? props.defaultView ?? IDENTITY_VIEW,
  };
}

// Zooms about the pointer: the graph point under it stays under it
function zoomedView(
  props: Readonly<PanZoomSvgProps>,
  current: View,
  event: SvgEvent<WheelEvent>,
): View {
  const rect = event.currentTarget.getBoundingClientRect();
  const at = {
    x:
      current.x +
      ((event.clientX - rect.left) / rect.width) * (props.width / current.k),
    y:
      current.y +
      ((event.clientY - rect.top) / rect.height) * (props.height / current.k),
  };
  const factor = event.deltaY < 0 ? ZOOM.step : 1 / ZOOM.step;
  const k = Math.min(ZOOM.max, Math.max(ZOOM.min, current.k * factor));
  return {
    k,
    x: at.x - (at.x - current.x) * (current.k / k),
    y: at.y - (at.y - current.y) * (current.k / k),
  };
}

/**
 * An SVG sized to its content, with wheel zoom, drag pan and double-click
 * reset. Panning and zooming change only the `viewBox`.
 */
function PanZoomSvg(props: Readonly<PanZoomSvgProps>): JSX.Element {
  const { reset, setView, view } = createViewState(props);
  const gesture: { drag?: Drag } = {};

  createEffect(
    () => props.api,
    (register) => {
      register?.({
        fit: () => {
          setView(IDENTITY_VIEW);
        },
        reset,
      });
    },
  );

  const pan = (event: SvgEvent<PointerEvent>): void => {
    const { drag } = gesture;
    if (drag === undefined) {
      return;
    }
    const current = view();
    const scale =
      props.width /
      current.k /
      event.currentTarget.getBoundingClientRect().width;
    setView({
      k: current.k,
      x: drag.origin.x - (event.clientX - drag.from.x) * scale,
      y: drag.origin.y - (event.clientY - drag.from.y) * scale,
    });
  };

  return (
    <svg
      class={props.class}
      viewBox={`${String(view().x)} ${String(view().y)} ${String(props.width / view().k)} ${String(props.height / view().k)}`}
      style={{
        "aspect-ratio": `${String(props.width)} / ${String(props.height)}`,
        cursor: "grab",
        display: "block",
        "max-height": props.maxHeight ?? "80vh",
        "max-width": `${String(props.width)}px`,
        "user-select": "none",
        width: "100%",
      }}
      onWheel={(event) => {
        event.preventDefault();
        setView(zoomedView(props, view(), event));
      }}
      onPointerDown={(event) => {
        const current = view();
        gesture.drag = {
          from: { x: event.clientX, y: event.clientY },
          origin: { x: current.x, y: current.y },
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={pan}
      onPointerUp={() => {
        delete gesture.drag;
      }}
      onDblClick={reset}
    >
      {props.children}
    </svg>
  );
}

export { IDENTITY_VIEW, PanZoomSvg };
export type { PanZoomApi, PanZoomSvgProps, View };
