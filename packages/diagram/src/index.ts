// Core: no Solid imports
export { runLayout } from "./core/elk";
export type { ElkLayouter } from "./core/elk";
export {
  bandBoxes,
  edgePath,
  edgePoints,
  flatten,
  polylinePath,
} from "./core/flatten";
export type { Band, BandBox, Flat, Placed, PlacedEdge } from "./core/flatten";
export type { Box, Pt } from "./core/geometry";
// Solid layer
export { Diagram } from "./diagram";
export type { DiagramProps } from "./diagram";
export { IDENTITY_VIEW, PanZoomSvg } from "./pan-zoom-svg";
export type { PanZoomApi, PanZoomSvgProps, View } from "./pan-zoom-svg";
export { chartAccent, EdgePath, GroupBox, NodeBox } from "./renderers";
export type {
  EdgeRenderProps,
  GroupRenderProps,
  NodeMeta,
  NodeRenderProps,
} from "./renderers";

export { Router } from "../vendor/ortho-router";
export type { Side } from "../vendor/ortho-router";
// Re-exported ELK types so consumers never import elkjs directly
export type {
  ElkExtendedEdge,
  ElkLabel,
  ElkNode,
  LayoutOptions,
} from "elkjs/lib/elk-api";
