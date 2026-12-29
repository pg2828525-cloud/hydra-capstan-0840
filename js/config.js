(function (global) {
  "use strict";

  const TILE = 48;
  const COLS = 20;
  const ROWS = 12;

  const WIDTH = COLS * TILE;   // 960
  const HEIGHT = ROWS * TILE;  // 576

  const STATES = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    CAUGHT: "CAUGHT",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    VICTORY: "VICTORY"
  });

  const TILES = Object.freeze({
    FLOOR: 0,
    WALL: 1,
    WATER: 2,
    CRATE: 3,
    BRIDGE: 4,
    GRATE: 5,
    TURBINE: 6
  });

  const COLORS = Object.freeze({
    floorA: "#162028",
    floorB: "#1a252e",
    gridLine: "rgba(155, 185, 205, 0.08)",
    wallTop: "#3d4a54",
    wallTopInner: "#4a5863",
    wallFace: "#1c262e",
    wallBorder: "#5b6b78",
    wallMoss: "#2d4c44",
    waterDeep: "#0b2a38",
    waterMid: "#113d50",
    waterFoam: "rgba(176, 232, 238, 0.28)",
    waterCurrent: "rgba(120, 214, 224, 0.34)",
    bridgeDeck: "#4a3e31",
    bridgePlank: "#352b22",
    bridgeRail: "#78858f",
    grateBg: "#121a20",
    grateBar: "#364552",
    crate: "#47392b",
    crateTrim: "#876944",
    gateClosed: "#5e2b24",
    gateOpen: "#1d403b",
    capstanOff: "#d69e42",
    capstanOn: "#3fc4b4",
    player: "#e8eff5",
    playerCloak: "#2c6b74",
    playerSneak: "#3fc4b4",
    sentryBody: "#2d2a32",
    sentryCore: "#e25353",
    sentryAlert: "#ff8c42",
    exitLocked: "#4a5b6b",
    exitOpen: "#4cc98d",
    coneIdle: "rgba(232, 180, 86, 0.19)",
    coneAlert: "rgba(226, 83, 83, 0.32)",
    conduitOff: "rgba(214, 158, 66, 0.32)",
    conduitOn: "rgba(63, 196, 180, 0.78)"
  });

  const PLAYER = Object.freeze({
    radius: 13,
    walkSpeed: 158,
    sneakSpeed: 88,
    interactRadius: 56
  });

  const STEALTH = Object.freeze({
    alertGainPerSec: 1.35,
    alertDecayPerSec: 0.7,
    sneakDetectionFactor: 0.65,
    coneRays: 34
  });

  global.HCConfig = {
    TILE,
    COLS,
    ROWS,
    WIDTH,
    HEIGHT,
    STATES,
    TILES,
    COLORS,
    PLAYER,
    STEALTH
  };
})(window);
