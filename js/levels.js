(function (global) {
  "use strict";

  const { TILES, TILE } = global.HCConfig;

  // Legend:
  // # = WALL (stone masonry embankment)
  // . = FLOOR (flagstone aqueduct walkway)
  // ~ = WATER (braided delta channel)
  // C = CRATE (industrial cargo / mooring cover)
  // = = BRIDGE (timber & iron catwalk over canal)
  // + = GRATE (industrial iron floor grating)
  // T = TURBINE (recessed brass waterwheel in canal)
  function parseGrid(rows) {
    return rows.map((row) =>
      row.split("").map((ch) => {
        if (ch === "#") return TILES.WALL;
        if (ch === "~") return TILES.WATER;
        if (ch === "C") return TILES.CRATE;
        if (ch === "=") return TILES.BRIDGE;
        if (ch === "+") return TILES.GRATE;
        if (ch === "T") return TILES.TURBINE;
        return TILES.FLOOR;
      })
    );
  }

  function cellCenter(col, row) {
    return {
      x: col * TILE + TILE / 2,
      y: row * TILE + TILE / 2
    };
  }

  const LEVELS = [
    {
      name: "01 — TUTORIAL LOCK",
      hint: "TUTORIAL: Hold [E] at the brass capstan to tension the chain, rebound the barge off the angled bumpers, and open the gate!",
      grid: parseGrid([
        "####################",
        "#...+..+...#...++..#",
        "#...+..+...#...++..#",
        "#...+..+...#...++..#",
        "#...+..+...#...++..#",
        "#...####...#...#####",
        "#...++++...#...++..#",
        "#...++++...#...++..#",
        "#..++++~~==~~..++..#",
        "#..+...~~..~~..++..#",
        "#..+...~~..~~......#",
        "####################"
      ]),
      lanterns: [
        { col: 1.5, row: 1.2 },
        { col: 6.5, row: 1.5 },
        { col: 12.2, row: 1.5 },
        { col: 2.5, row: 9.2 },
        { col: 17.5, row: 2.2 },
        { col: 13.5, row: 9.5 }
      ],
      spawn: { col: 1.5, row: 8.5 },
      exit: { col: 17.5, row: 2.5 },
      capstans: [
        { id: "v1", col: 3.5, row: 9.5, gateIds: ["g1"], turned: false }
      ],
      gates: [
        { id: "g1", col: 11, row: 10, w: 1, h: 1, open: false }
      ],
      barges: [
        {
          id: "b1",
          col: 7.5,
          row: 9.5,
          w: 36,
          h: 22,
          mass: 2.6,
          currentX: 8,
          currentY: 0,
          capstanId: "v1",
          targetCol: 10.2,
          targetRow: 9.5
        }
      ],
      bumpers: [
        { x1: 9.9, y1: 8.2, x2: 10.8, y2: 9.1 },
        { x1: 6.2, y1: 10.6, x2: 7.1, y2: 9.7 }
      ],
      sentries: [
        {
          col: 15.5,
          row: 6.5,
          range: 165,
          fov: 0.78,
          angle: -Math.PI / 2,
          sweepMin: -Math.PI * 0.82,
          sweepMax: -Math.PI * 0.18,
          speed: 0.65,
          dir: 1
        }
      ]
    },
    {
      name: "02 — DUAL TARGET MANIFOLD",
      hint: "DUAL CHALLENGE: Coordinate both capstans to rebound both barges across the split lanes while timing the stronger shifting currents.",
      grid: parseGrid([
        "####################",
        "#..++#..~~~~..#..++#",
        "#.C++#..~T~~..#..C.#",
        "#..++#..====..#..++#",
        "#..++#..~~~~..#..++#",
        "#..###...C....###..#",
        "#..~~==~~..#..~~==~#",
        "#..~~..~~..#..~~..~#",
        "#..~~..~C..#..~~T.~#",
        "#..++..++..#..++..+#",
        "#..++..++..#..++...#",
        "####################"
      ]),
      lanterns: [
        { col: 2.5, row: 1.5 },
        { col: 9.5, row: 9.5 },
        { col: 12.2, row: 1.5 },
        { col: 17.5, row: 1.5 },
        { col: 1.5, row: 9.5 },
        { col: 14.5, row: 9.5 }
      ],
      spawn: { col: 1.5, row: 9.5 },
      exit: { col: 17.5, row: 1.5 },
      capstans: [
        { id: "v1", col: 2.5, row: 1.5, gateIds: ["g1"], turned: false },
        { id: "v2", col: 9.5, row: 9.5, gateIds: ["g2"], turned: false }
      ],
      gates: [
        { id: "g1", col: 11, row: 6, w: 1, h: 1, open: false },
        { id: "g2", col: 14, row: 4, w: 1, h: 1, open: false }
      ],
      barges: [
        {
          id: "b1",
          col: 9.5,
          row: 1.5,
          w: 38,
          h: 22,
          mass: 2.8,
          currentX: -28,
          currentY: 10,
          capstanId: "v1",
          targetCol: 11.4,
          targetRow: 1.5
        },
        {
          id: "b2",
          col: 4.5,
          row: 7.5,
          w: 34,
          h: 20,
          mass: 2.5,
          currentX: 8,
          currentY: 26,
          capstanId: "v2",
          targetCol: 7.4,
          targetRow: 7.5
        }
      ],
      bumpers: [
        { x1: 8.2, y1: 1.1, x2: 9.0, y2: 2.0 },
        { x1: 11.1, y1: 2.1, x2: 11.9, y2: 1.2 },
        { x1: 3.2, y1: 6.4, x2: 4.1, y2: 7.3 },
        { x1: 6.8, y1: 8.2, x2: 7.7, y2: 7.2 }
      ],
      sentries: [
        {
          col: 3.5,
          row: 4.5,
          range: 195,
          fov: 0.88,
          angle: Math.PI / 2,
          sweepMin: Math.PI * 0.15,
          sweepMax: Math.PI * 0.85,
          speed: 1.15,
          dir: 1
        },
        {
          col: 12.5,
          row: 2.5,
          range: 205,
          fov: 0.88,
          angle: Math.PI,
          sweepMin: Math.PI * 0.55,
          sweepMax: Math.PI * 1.35,
          speed: 1.22,
          dir: -1
        },
        {
          col: 15.5,
          row: 8.5,
          range: 195,
          fov: 0.9,
          angle: Math.PI,
          sweepMin: Math.PI * 0.55,
          sweepMax: Math.PI * 1.45,
          speed: 1.28,
          dir: 1
        }
      ]
    },
    {
      name: "03 — HYDRA CORE",
      hint: "Three interlocking aqueduct capstans seal the central turbine core. Time the sweeps across the bridges.",
      grid: parseGrid([
        "####################",
        "#..+#..++.#..+#..++#",
        "#..+#..C..#..+#..C.#",
        "#..~#..++.#..~#..++#",
        "#..=#..#..#..=#..++#",
        "#..+...#..+..+.....#",
        "#..~~..#..C..~T..###",
        "#..=T..#..+..~~..++#",
        "#..~~..#..#..~~..++#",
        "#..C+..#..#..C+..++#",
        "#...+..++.#...+..++#",
        "####################"
      ]),
      lanterns: [
        { col: 1.5, row: 1.5 },
        { col: 9.0, row: 1.5 },
        { col: 17.5, row: 10.5 },
        { col: 18.0, row: 1.5 },
        { col: 1.5, row: 10.5 },
        { col: 12.5, row: 5.5 }
      ],
      spawn: { col: 1.5, row: 10.5 },
      exit: { col: 18.0, row: 1.5 },
      capstans: [
        { id: "v1", col: 1.5, row: 1.5, gateIds: ["g1"], turned: false },
        { id: "v2", col: 9.0, row: 1.5, gateIds: ["g2"], turned: false },
        { id: "v3", col: 17.5, row: 10.5, gateIds: ["g3"], turned: false }
      ],
      gates: [
        { id: "g1", col: 5, row: 10, w: 1, h: 1, open: false },
        { id: "g2", col: 10, row: 5, w: 1, h: 1, open: false },
        { id: "g3", col: 14, row: 4, w: 1, h: 1, open: false }
      ],
      barges: [
        {
          id: "b1",
          col: 3.5,
          row: 6.5,
          w: 34,
          h: 22,
          mass: 3.2,
          currentX: 0,
          currentY: 18,
          capstanId: "v1",
          targetCol: 3.5,
          targetRow: 8.4
        }
      ],
      sentries: [
        {
          col: 6.5,
          row: 1.5,
          range: 175,
          fov: 0.85,
          angle: Math.PI * 0.5,
          sweepMin: Math.PI * 0.15,
          sweepMax: Math.PI * 0.85,
          speed: 1.08,
          dir: 1
        },
        {
          col: 12.5,
          row: 6.5,
          range: 200,
          fov: 0.88,
          angle: 0,
          sweepMin: -Math.PI,
          sweepMax: Math.PI,
          speed: 0.72,
          continuous: true,
          dir: 1
        },
        {
          col: 16.5,
          row: 3.5,
          range: 175,
          fov: 0.85,
          angle: Math.PI,
          sweepMin: Math.PI * 0.55,
          sweepMax: Math.PI * 1.45,
          speed: 1.02,
          dir: -1
        }
      ]
    }
  ];

  global.HCLevels = {
    LEVELS,
    cellCenter
  };
})(window);
