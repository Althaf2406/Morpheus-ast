export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly id: "horizontal" | "vertical";
  readonly width: number;
  readonly height: number;
  readonly engine: Point;
  readonly spine: string;
  readonly stages: readonly Point[];
  readonly nameOffset: Point;
  readonly lineOffset: Point;
  readonly anchor: "middle" | "start";
  /** One path per body, in BODIES order. */
  readonly branches: readonly string[];
  /** Top-left corner of each body, in BODIES order. */
  readonly bodies: readonly Point[];
}
export const BODY_WIDTH = 300;
export const BODY_HEIGHT = 100;
export const HORIZONTAL: Layout = {
  id: "horizontal",
  width: 940,
  height: 370,
  engine: { x: 0, y: 24 },
  spine: "M30 100 H910",
  stages: [132, 357, 582, 807].map((x) => ({ x, y: 100 })),
  nameOffset: { x: 0, y: -38 },
  lineOffset: { x: 0, y: 46 },
  anchor: "middle",
  branches: ["M245 100 V195 H150 V250", "M470 100 V250", "M695 100 V195 H790 V250"],
  bodies: [
    { x: 0, y: 250 },
    { x: 320, y: 250 },
    { x: 640, y: 250 },
  ],
};
export const VERTICAL: Layout = {
  id: "vertical",
  width: 340,
  height: 732,
  engine: { x: 0, y: 16 },
  spine: "M18 44 V310",
  stages: [70, 150, 230, 310].map((y) => ({ x: 18, y })),
  nameOffset: { x: 26, y: 6 },
  lineOffset: { x: 26, y: 30 },
  anchor: "start",
  branches: ["M18 310 V422 H34", "M18 310 V542 H34", "M18 310 V662 H34"],
  bodies: [
    { x: 34, y: 372 },
    { x: 34, y: 492 },
    { x: 34, y: 612 },
  ],
};
