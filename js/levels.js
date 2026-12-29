(function (global) {
  "use strict";

  const { TILES, TILE } = global.HCConfig;

  // Legend:
  // # = WALL, . = FLOOR, ~ = WATER, C = CRATE
  function parseGrid(rows) {
    return rows.map((row) =>
      row.split("").map((ch) => {
        if (ch === "#") return TILES.WALL;
        if (ch === "~") return TILES.WATER;
        if (ch === "C") return TILES.CRATE;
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
      name: "01 — BALLAST LOCK",
      hint: "Crank the brass capstan [E] to unseal the sluice gate, then slip to the exit.",
      grid: parseGrid([
        "####################",
        "#...#......#.......#",
        "#...#..C...#..~~...#",
        "#...#......#..~~...#",
        "#..........#.......#",
        "#...####...#...#####",
        "#...#......#.......#",
        "#...#..~~..#..C....#",
        "#......~~..#.......#",
        "#...C......#.......#",
        "#..................#",
        "####################"
      ]),
      spawn: { col: 1.5, row: 1.5 },
      exit: { col: 17.5, row: 2.5 },
      capstans: [
        { id: "v1", col: 2.5, row: 9.5, gateIds: ["g1"], turned: false }
      ],
      gates: [
        { id: "g1", col: 11, row: 10, w: 1, h: 1, open: false },
        { id: "g2", col: 11, row: 9, w: 1, h: 1, open: true, hidden: true }
      ].slice(0, 1),
      sentries: [
        {
          col: 7.5,
          row: 5.5,
          range: 205,
          fov: 0.95,
          angle: Math.PI,
          sweepMin: Math.PI * 0.45,
          sweepMax: Math.PI * 1.45,
          speed: 0.85,
          dir: 1
        },
        {
          col: 15.5,
          row: 7.5,
          range: 195,
          fov: 0.9,
          angle: -Math.PI / 2,
          sweepMin: -Math.PI * 0.9,
          sweepMax: -Math.PI * 0.1,
          speed: 1.0,
          dir: 1
        }
      ]
    },
    {
      name: "02 — TWIN MANIFOLD",
      hint: "Two capstans control the bulkhead. Use crates to break Hydra sightlines.",
      grid: parseGrid([
        "####################",
        "#....#........#....#",
        "#.C..#..~~....#..C.#",
        "#....#..~~....#....#",
        "#....#........#....#",
        "#..###...C....###..#",
        "#..........#.......#",
        "#...~~.....#...~~..#",
        "#...~~..C..#...~~..#",
        "#..........#.......#",
        "#..........#.......#",
        "####################"
      ]),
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
      sentries: [
        {
          col: 3.5,
          row: 4.5,
          range: 185,
          fov: 0.85,
          angle: Math.PI / 2,
          sweepMin: Math.PI * 0.15,
          sweepMax: Math.PI * 0.85,
          speed: 0.95,
          dir: 1
        },
        {
          col: 12.5,
          row: 2.5,
          range: 205,
          fov: 0.85,
          angle: Math.PI,
          sweepMin: Math.PI * 0.55,
          sweepMax: Math.PI * 1.35,
          speed: 1.05,
          dir: -1
        },
        {
          col: 15.5,
          row: 8.5,
          range: 190,
          fov: 0.9,
          angle: Math.PI,
          sweepMin: Math.PI * 0.55,
          sweepMax: Math.PI * 1.45,
          speed: 1.15,
          dir: 1
        }
      ]
    },
    {
      name: "03 — HYDRA CORE",
      hint: "Three interlocking valves seal the core exit. Move calmly and time the sweeps.",
      grid: parseGrid([
        "####################",
        "#...#.....#...#....#",
        "#...#..C..#...#..C.#",
        "#...#.....#...#....#",
        "#...#..#..#...#....#",
        "#......#...........#",
        "#..~~..#..C..~~..###",
        "#..~~..#.....~~....#",
        "#......#..#........#",
        "#..C...#..#...C....#",
        "#.........#........#",
        "####################"
      ]),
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
      sentries: [
        {
          col: 6.5,
          row: 1.5,
          range: 175,
          fov: 0.85,
          angle: Math.PI * 0.5,
          sweepMin: Math.PI * 0.15,
          sweepMax: Math.PI * 0.85,
          speed: 1.1,
          dir: 1
        },
        {
          col: 12.5,
          row: 6.5,
          range: 200,
          fov: 0.9,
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
          speed: 1.05,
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
