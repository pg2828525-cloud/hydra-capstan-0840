(function () {
  "use strict";

  const { STATES } = window.HCConfig;
  const { LEVELS } = window.HCLevels;

  const canvas = document.getElementById("game-canvas");
  const hudLevel = document.getElementById("hud-level");
  const hudBarge = document.getElementById("hud-barge");
  const hudCapstan = document.getElementById("hud-capstan");
  const hudTension = document.getElementById("hud-tension");
  const hudCurrent = document.getElementById("hud-current");
  const hudValves = document.getElementById("hud-valves");
  const hudAlert = document.getElementById("hud-alert");
  const hudTime = document.getElementById("hud-time");
  const statusHint = document.getElementById("status-hint");
  const statePill = document.getElementById("state-pill");

  const overlays = {
    [STATES.MENU]: document.getElementById("overlay-menu"),
    [STATES.PAUSED]: document.getElementById("overlay-pause"),
    [STATES.CAUGHT]: document.getElementById("overlay-caught"),
    [STATES.LEVEL_COMPLETE]: document.getElementById("overlay-complete"),
    [STATES.VICTORY]: document.getElementById("overlay-victory")
  };

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function updateHud(st) {
    hudLevel.textContent = `${String(st.levelIndex + 1).padStart(2, "0")} / ${String(LEVELS.length).padStart(2, "0")}`;
    hudValves.textContent = `${st.valvesTurned} / ${st.totalValves}`;
    hudAlert.style.width = `${Math.round(st.alert * 100)}%`;
    const remaining = st.timeLimit > 0 ? Math.max(0, st.timeLimit - st.levelTime) : st.levelTime;
    hudTime.textContent = formatTime(remaining);

    const b = st.barges && st.barges[0];
    hudBarge.textContent = b ? `${Math.round(b.x)},${Math.round(b.y)}` : "--,--";

    const activeCap = (st.capstans || []).find((c) => c.cranking) || (st.capstans || [])[0];
    const deg = activeCap ? Math.round((((activeCap.spin * 180) / Math.PI) % 360 + 360) % 360) : 0;
    hudCapstan.textContent = `${deg}°`;

    const maxTension = Math.max(0, ...(st.barges || []).map((bg) => bg.chainTension || 0));
    hudTension.textContent = `${Math.round(maxTension * 100)}%`;

    const cur = st.current || { angle: 0 };
    const curDeg = Math.round((cur.angle * 180) / Math.PI);
    const arrow = curDeg > 20 ? "↘" : curDeg < -20 ? "↗" : "→";
    hudCurrent.textContent = `${arrow} ${curDeg}°`;

    if (st.mode === STATES.PLAYING && st.level) {
      statusHint.textContent = st.level.hint;
    }
  }

  function syncOverlays(mode, _prev, st) {
    Object.entries(overlays).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle("hidden", key !== mode);
    });
    statePill.textContent = `STATE: ${mode}`;

    if (mode === STATES.CAUGHT) {
      const ct = document.getElementById("caught-title");
      const cr = document.getElementById("caught-reason");
      if (ct) ct.textContent = st.failTitle || "SPOTTED BY HYDRA";
      if (cr) cr.textContent = st.failReason || "The turret locked onto your silhouette.";
    } else if (mode === STATES.LEVEL_COMPLETE) {
      document.getElementById("complete-title").textContent = `SECTOR 0${st.levelIndex + 1} CLEARED`;
      document.getElementById("complete-stats").textContent =
        `Sector Time: ${formatTime(st.levelTime)} • Total: ${formatTime(st.totalTime)}`;
    } else if (mode === STATES.VICTORY) {
      document.getElementById("victory-stats").textContent =
        `All ${LEVELS.length} sectors infiltrated in ${formatTime(st.totalTime)}.`;
    } else if (mode === STATES.MENU) {
      statusHint.innerHTML = "Press <strong>ENTER SECTOR 01</strong> to begin.";
    }
  }

  const stateManager = new window.HCStateManager();
  stateManager.onChange(syncOverlays);

  const renderer = new window.HCRenderer(canvas);
  const input = window.HCInput;
  input.attach(canvas);

  const engine = new window.HCGameEngine({
    stateManager,
    renderer,
    input,
    audio: window.HCAudio,
    onHudUpdate: updateHud
  });

  // UI buttons
  document.getElementById("btn-play").addEventListener("click", () => engine.startNewGame());
  document.querySelectorAll(".level-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-level")) || 0;
      window.HCAudio.unlock();
      stateManager.state.totalTime = 0;
      engine.loadLevel(idx);
      stateManager.setMode(STATES.PLAYING);
    });
  });
  document.getElementById("btn-resume").addEventListener("click", () => engine.togglePause());
  document.getElementById("btn-pause-restart").addEventListener("click", () => engine.restartLevel());
  document.getElementById("btn-menu").addEventListener("click", () => stateManager.setMode(STATES.MENU));
  document.getElementById("btn-retry").addEventListener("click", () => engine.restartLevel());
  document.getElementById("btn-caught-menu").addEventListener("click", () => stateManager.setMode(STATES.MENU));
  document.getElementById("btn-next").addEventListener("click", () => engine.nextLevel());
  document.getElementById("btn-complete-replay").addEventListener("click", () => engine.restartLevel());
  document.getElementById("btn-play-again").addEventListener("click", () => engine.startNewGame());
  document.getElementById("btn-victory-menu").addEventListener("click", () => stateManager.setMode(STATES.MENU));

  document.getElementById("btn-pause").addEventListener("click", () => engine.togglePause());
  document.getElementById("btn-restart").addEventListener("click", () => engine.restartLevel());
  const btnMute = document.getElementById("btn-mute");
  btnMute.addEventListener("click", () => {
    const muted = window.HCAudio.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
  });

  window.addEventListener("resize", () => renderer.resize());

  syncOverlays(STATES.MENU, null, stateManager.state);
  engine.startLoop();
})();
