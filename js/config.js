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
    CRATE: 3
  });

  const COLORS = Object.freeze({
    floorA: "#111b25",
    floorB: "#14202b",
    gridLine: "rgba(120, 160, 190, 0.06)",
    wallTop: "#243545",
    wallFace: "#17232f",
    wallBorder: "#344c63",
    water: "#0c2838",
    waterRim: "#1f536e",
    crate: "#3c3226",
    crateTrim: "#6e5538",
    gateClosed: "#7a3b2e",
    gateOpen: "#254d47",
    capstanOff: "#c9923c",
    capstanOn: "#3fc4b4",
    player: "#e8eff5",
    playerCloak: "#2c6b74",
    playerSneak: "#3fc4b4",
    sentryBody: "#2d2a32",
    sentryCore: "#e25353",
    sentryAlert: "#ff8c42",
    exitLocked: "#425261",
    exitOpen: "#4cc98d",
    coneIdle: "rgba(226, 174, 83, 0.19)",
    coneAlert: "rgba(226, 83, 83, 0.30)",
    conduitOff: "rgba(224, 166, 75, 0.25)",
    conduitOn: "rgba(63, 196, 180, 0.72)"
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
