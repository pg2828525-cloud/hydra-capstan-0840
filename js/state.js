(function (global) {
  "use strict";

  const { STATES } = global.HCConfig;

  function createGameState() {
    return {
      mode: STATES.MENU,
      levelIndex: 0,
      levelTime: 0,
      totalTime: 0,
      alert: 0,           // 0..1
      alertSource: null,
      valvesTurned: 0,
      totalValves: 0,
      level: null,
      player: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        sneaking: false,
        moving: false,
        stepTimer: 0,
        walkCycle: 0,
        interactTimer: 0,
        interactTarget: null,
        nearDanger: false
      },
      sentries: [],
      capstans: [],
      gates: [],
      barges: [],
      current: { angle: 0, strength: 1, x: 1, y: 0, phase: 0 },
      exit: { x: 0, y: 0, open: false },
      particles: [],
      floatingHint: "",
      shake: 0,
      listeners: []
    };
  }

  class StateManager {
    constructor() {
      this.state = createGameState();
    }

    onChange(fn) {
      this.state.listeners.push(fn);
    }

    setMode(nextMode) {
      if (this.state.mode === nextMode) return;
      const prev = this.state.mode;
      this.state.mode = nextMode;
      for (const fn of this.state.listeners) {
        fn(nextMode, prev, this.state);
      }
    }

    is(mode) {
      return this.state.mode === mode;
    }

    resetTimersForLevel() {
      this.state.levelTime = 0;
      this.state.alert = 0;
      this.state.alertSource = null;
      this.state.shake = 0;
    }
  }

  global.HCStateManager = StateManager;
})(window);
