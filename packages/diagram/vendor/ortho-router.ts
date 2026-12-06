/**
 * Grid-based orthogonal edge router: A* over cells with a turn penalty, avoiding cards and preferring gutters.
 *
 * Vendored from the elk-js-example prototype. Only the non-null assertions and
 * return types that the strict compiler options need were added, so it sits
 * under `vendor/`, which the lint config skips.
 */
import type { Box, Pt } from "../src/core/geometry";

export type Side = "N" | "S" | "E" | "W";

const CELL = 8;
const PAD = 3;
const TURN = 6;
const SOFT = 2;
const SHARED = 5;
const NEAR = 1;
const DIRS: Record<Side, Pt> = {
  N: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  E: { x: 1, y: 0 },
  W: { x: -1, y: 0 },
};
const SIDES: Side[] = ["N", "S", "E", "W"];

class Heap {
  private keys: number[] = [];
  private pri: number[] = [];
  get size() {
    return this.keys.length;
  }
  push(k: number, p: number) {
    this.keys.push(k);
    this.pri.push(p);
    let i = this.keys.length - 1;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (this.pri[j]! <= this.pri[i]!) break;
      this.swap(i, j);
      i = j;
    }
  }
  pop(): number {
    const top = this.keys[0];
    const lk = this.keys.pop()!,
      lp = this.pri.pop()!;
    if (this.keys.length) {
      this.keys[0] = lk;
      this.pri[0] = lp;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          r = l + 1;
        let m = i;
        if (l < this.pri.length && this.pri[l]! < this.pri[m]!) m = l;
        if (r < this.pri.length && this.pri[r]! < this.pri[m]!) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top!;
  }
  private swap(i: number, j: number) {
    [this.keys[i], this.keys[j]] = [this.keys[j]!, this.keys[i]!];
    [this.pri[i], this.pri[j]] = [this.pri[j]!, this.pri[i]!];
  }
}

export class Router {
  private cols: number;
  private rows: number;
  private hard: Uint8Array;
  private cost: Float32Array;
  private used: Uint16Array;
  /** Edge group that first claimed each cell; later edges of the same group may share it for free. */
  private owner = new Map<number, string>();

  constructor(opts: {
    width: number;
    height: number;
    margin: number;
    obstacles: Box[];
    soft: Box[];
  }) {
    this.cols = Math.ceil(opts.width / CELL);
    this.rows = Math.ceil(opts.height / CELL);
    this.hard = new Uint8Array(this.cols * this.rows);
    this.cost = new Float32Array(this.cols * this.rows);
    this.used = new Uint16Array(this.cols * this.rows);
    for (const b of opts.soft) this.paint(b, 0, (i) => (this.cost[i]! += SOFT));
    const m = Math.floor(opts.margin / CELL);
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++)
        if (x < m || y < m || x >= this.cols - m || y >= this.rows - m)
          this.cost[y * this.cols + x]! += SOFT;
    for (const b of opts.obstacles)
      this.paint(
        {
          x: b.x - PAD,
          y: b.y - PAD,
          width: b.width + 2 * PAD,
          height: b.height + 2 * PAD,
        },
        0,
        (i) => (this.hard[i] = 1),
      );
  }

  private paint(b: Box, pad: number, f: (i: number) => void) {
    const x0 = Math.max(0, Math.floor(b.x / CELL) - pad),
      y0 = Math.max(0, Math.floor(b.y / CELL) - pad),
      x1 = Math.min(this.cols - 1, Math.ceil((b.x + b.width) / CELL) - 1 + pad),
      y1 = Math.min(
        this.rows - 1,
        Math.ceil((b.y + b.height) / CELL) - 1 + pad,
      );
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) f(y * this.cols + x);
  }

  private cell(p: Pt) {
    return { x: Math.round(p.x / CELL), y: Math.round(p.y / CELL) };
  }

  /** Mark cells under an existing polyline so later routes keep clear of it. */
  reserve(pts: Pt[], group?: string): void {
    for (let i = 1; i < pts.length; i++) {
      const a = this.cell(pts[i - 1]!),
        b = this.cell(pts[i]!);
      const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let k = 0; k <= steps; k++) {
        const x = Math.round(a.x + ((b.x - a.x) * k) / (steps || 1)),
          y = Math.round(a.y + ((b.y - a.y) * k) / (steps || 1));
        if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) {
          this.used[y * this.cols + x]!++;
          if (group && !this.owner.has(y * this.cols + x))
            this.owner.set(y * this.cols + x, group);
        }
      }
    }
  }

  /** True if the box covers a card or a line other than `own`. */
  blocked(b: Box, own: Pt[]): boolean {
    const mine = new Set<number>();
    const save = this.used;
    this.used = new Uint16Array(this.cols * this.rows);
    this.reserve(own);
    this.used.forEach((v, i) => v && mine.add(i));
    this.used = save;
    let hit = false;
    this.paint(b, 0, (i) => {
      if (this.hard[i] || this.used[i]! > (mine.has(i) ? 1 : 0)) hit = true;
    });
    return hit;
  }

  private port(b: Box, side: Side): Pt {
    const d = DIRS[side];
    return {
      x: b.x + b.width / 2 + (d.x * b.width) / 2,
      y: b.y + b.height / 2 + (d.y * b.height) / 2,
    };
  }

  /** `groups` are ids (e.g. source and target) whose earlier routes this one may run along, forming a tree. */
  route(
    from: Box,
    fromSide: Side,
    to: Box,
    toSide: Side,
    groups: string[] = [],
  ): Pt[] {
    const p0 = this.port(from, fromSide),
      p1 = this.port(to, toSide);
    const d0 = DIRS[fromSide],
      d1 = DIRS[toSide];
    // First and last cells are the nearest free cells straight out from each port; the final step heads into the target.
    const outside = (p: Pt, d: Pt) => {
      let c = this.cell(p);
      for (let i = 0; i < 10 && this.hard[c.y * this.cols + c.x]; i++)
        c = { x: c.x + d.x, y: c.y + d.y };
      return c;
    };
    const start = outside(p0, d0);
    const goal = outside(p1, d1);
    const cells =
      this.search(start, fromSide, goal, toSide, true, groups) ??
      this.search(start, fromSide, goal, toSide, false, groups);
    const pts: Pt[] = cells
      ? [p0, ...cells.map((c) => ({ x: c.x * CELL, y: c.y * CELL })), p1]
      : fromSide === "N" || fromSide === "S"
        ? [
            p0,
            { x: p0.x, y: (p0.y + p1.y) / 2 },
            { x: p1.x, y: (p0.y + p1.y) / 2 },
            p1,
          ]
        : [
            p0,
            { x: (p0.x + p1.x) / 2, y: p0.y },
            { x: (p0.x + p1.x) / 2, y: p1.y },
            p1,
          ];
    // Snap the first and last straight runs onto the port coordinates, then drop collinear points.
    const snap = (i: number, step: number, p: Pt, vertical: boolean) => {
      const key = vertical ? "x" : "y";
      const ref = pts[i]![key];
      for (; i > 0 && i < pts.length - 1 && pts[i]![key] === ref; i += step)
        pts[i] = { ...pts[i]!, [key]: p[key] };
    };
    snap(1, 1, p0, fromSide === "N" || fromSide === "S");
    snap(pts.length - 2, -1, p1, toSide === "N" || toSide === "S");
    const out: Pt[] = [pts[0]!];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1]!,
        c = pts[i + 1]!,
        b = pts[i]!;
      if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y))
        continue;
      out.push(b);
    }
    out.push(pts[pts.length - 1]!);
    this.reserve(out, groups[0]);
    return out;
  }

  /** A* over (cell, heading); `strict` requires arriving at the goal heading into the target side. */
  private search(
    start: Pt,
    fromSide: Side,
    goal: Pt,
    toSide: Side,
    strict: boolean,
    groups: string[],
  ): Pt[] | null {
    const goalDir = SIDES.indexOf(
      toSide === "N" ? "S" : toSide === "S" ? "N" : toSide === "E" ? "W" : "E",
    );
    const n = this.cols * this.rows;
    const g = new Float64Array(n * 4).fill(Infinity);
    const prev = new Int32Array(n * 4).fill(-1);
    const open = new Heap();
    const closed = new Uint8Array(n * 4);
    const key = (x: number, y: number, dir: number) =>
      (y * this.cols + x) * 4 + dir;
    const h = (x: number, y: number) =>
      Math.abs(x - goal.x) + Math.abs(y - goal.y);
    const startDir = SIDES.indexOf(fromSide);
    const s = key(start.x, start.y, startDir);
    g[s] = 0;
    open.push(s, h(start.x, start.y));
    let found = -1;
    while (open.size) {
      const cur = open.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      const dir = cur % 4,
        idx = (cur - dir) / 4,
        x = idx % this.cols,
        y = (idx - x) / this.cols;
      if (x === goal.x && y === goal.y && (!strict || dir === goalDir)) {
        found = cur;
        break;
      }
      for (let nd = 0; nd < 4; nd++) {
        const d = DIRS[SIDES[nd]!];
        const nx = x + d.x,
          ny = y + d.y;
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
        const ni = ny * this.cols + nx;
        if (this.hard[ni]) continue;
        const shared =
          this.used[ni]! > 0 && !groups.includes(this.owner.get(ni)!);
        let step =
          1 + this.cost[ni]! + (nd !== dir ? TURN : 0) + (shared ? SHARED : 0);
        if (!this.used[ni]) {
          const l = nx > 0 && this.used[ni - 1],
            r = nx < this.cols - 1 && this.used[ni + 1];
          const u = ny > 0 && this.used[ni - this.cols],
            dn = ny < this.rows - 1 && this.used[ni + this.cols];
          if (l || r || u || dn) step += NEAR;
        }
        const nk = key(nx, ny, nd);
        const ng = g[cur]! + step;
        if (ng < g[nk]!) {
          g[nk] = ng;
          prev[nk] = cur;
          open.push(nk, ng + h(nx, ny));
        }
      }
    }
    if (found < 0) {
      if (!strict) console.warn("no route", start, goal);
      return null;
    }
    const cells: Pt[] = [];
    for (let k = found; k >= 0; k = prev[k]!) {
      const dir = k % 4,
        idx = (k - dir) / 4;
      cells.push({ x: idx % this.cols, y: Math.floor(idx / this.cols) });
    }
    return cells.reverse();
  }
}
