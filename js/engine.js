(function (global) {
  "use strict";

  const { TILE, COLS, ROWS, STATES, TILES, PLAYER, STEALTH } = global.HCConfig;
  const { LEVELS, cellCenter } = global.HCLevels;

  class GameEngine {
    constructor({ stateManager, renderer, input, audio, onHudUpdate }) {
      this.sm = stateManager;
      this.renderer = renderer;
      this.input = input;
      this.audio = audio;
      this.onHudUpdate = onHudUpdate || (() => {});

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;

      this.loadLevel(0);
    }

    startLoop() {
      if (this.rafId !== null) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.elapsed += dt;

        this.update(dt);
        this.renderer.render(this.sm.state, this.elapsed, this.castRay.bind(this));
        this.input.endFrame();

        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    loadLevel(index) {
      const def = LEVELS[index];
      const st = this.sm.state;
      st.levelIndex = index;
      st.level = def;
      this.sm.resetTimersForLevel();

      const spawn = cellCenter(def.spawn.col - 0.5, def.spawn.row - 0.5);
      st.player = {
        x: def.spawn.col * TILE,
        y: def.spawn.row * TILE,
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
      };
      void spawn;

      st.gates = def.gates.map((g, i) => ({
        ...g,
        open: false,
        cx: g.col * TILE + TILE / 2,
        cy: g.row * TILE + TILE / 2,
        surgePhase: i * 1.8,
        surging: false
      }));

      st.capstans = def.capstans.map((c) => ({
        ...c,
        x: c.col * TILE,
        y: c.row * TILE,
        turned: false,
        spool: 0,           // 0..1 chain reel progress
        lockedNotch: 0,     // ratchet tooth lock (0..totalNotches)
        totalNotches: 6,
        lockFlash: 0,
        spin: 0,
        targetSpin: 0,
        cranking: false
      }));

      st.barges = (def.barges || []).map((b) => ({
        ...b,
        x: b.col * TILE,
        y: b.row * TILE,
        targetX: b.targetCol * TILE,
        targetY: b.targetRow * TILE,
        vx: 0,
        vy: 0,
        angle: 0,
        pulling: false,
        chainTension: 0,
        overloadTime: 0,
        delivered: false
      }));

      st.timeLimit = def.timeLimit || (index === 0 ? 120 : index === 1 ? 150 : 180);
      st.failTitle = "SPOTTED BY HYDRA";
      st.failReason = "The turret locked onto your silhouette.";

      st.sentries = def.sentries.map((s) => ({
        ...s,
        x: s.col * TILE,
        y: s.row * TILE,
        seeing: false
      }));

      st.exit = {
        x: def.exit.col * TILE,
        y: def.exit.row * TILE,
        open: false
      };

      st.valvesTurned = 0;
      st.totalValves = st.capstans.length;
      st.particles = [];
      st.floatingHint = "";

      this.onHudUpdate(st);
    }

    startNewGame() {
      this.audio.unlock();
      this.sm.state.totalTime = 0;
      this.loadLevel(0);
      this.sm.setMode(STATES.PLAYING);
    }

    restartLevel() {
      this.audio.unlock();
      this.loadLevel(this.sm.state.levelIndex);
      this.sm.setMode(STATES.PLAYING);
    }

    nextLevel() {
      this.audio.unlock();
      const next = this.sm.state.levelIndex + 1;
      if (next < LEVELS.length) {
        this.loadLevel(next);
        this.sm.setMode(STATES.PLAYING);
      } else {
        this.sm.setMode(STATES.VICTORY);
      }
    }

    togglePause() {
      if (this.sm.is(STATES.PLAYING)) {
        this.sm.setMode(STATES.PAUSED);
      } else if (this.sm.is(STATES.PAUSED)) {
        this.sm.setMode(STATES.PLAYING);
      }
    }

    update(dt) {
      const st = this.sm.state;

      // Global shortcuts
      if (this.input.consume("KeyM")) {
        this.audio.toggleMute();
      }
      if (this.input.consume("KeyP") || this.input.consume("Escape")) {
        this.togglePause();
      }
      if (this.input.consume("KeyR")) {
        if (st.mode === STATES.PLAYING || st.mode === STATES.CAUGHT || st.mode === STATES.PAUSED) {
          this.restartLevel();
          return;
        }
      }

      if (st.mode !== STATES.PLAYING) {
        // Gentle idle sentry animation on menu/background
        this._updateSentries(dt, false);
        this._updateParticles(dt);
        return;
      }

      st.levelTime += dt;
      st.totalTime += dt;
      st.shake = Math.max(0, st.shake - dt * 2.5);

      // Lose condition: Timer expires
      if (st.timeLimit > 0 && st.levelTime >= st.timeLimit) {
        st.failTitle = "TIMER EXPIRED";
        st.failReason = "Canal operations window closed before delivery.";
        this.audio.playCaught();
        this.sm.setMode(STATES.CAUGHT);
        this.onHudUpdate(st);
        return;
      }

      this._updatePlayer(dt);
      this._updateWaterCurrent(dt);
      this._updateCapstans(dt);
      this._updateBarges(dt);
      this._updateSentries(dt, true);
      this._updateParticles(dt);
      this._checkExit();

      this.onHudUpdate(st);
    }

    _updatePlayer(dt) {
      const st = this.sm.state;
      const p = st.player;

      // Cranking interaction animation lock
      if (p.interactTimer > 0) {
        p.interactTimer = Math.max(0, p.interactTimer - dt);
        p.moving = false;
        p.vx = 0;
        p.vy = 0;
        if (p.interactTarget) {
          p.angle = Math.atan2(p.interactTarget.y - p.y, p.interactTarget.x - p.x);
        }
        return;
      }

      // Check proximity to dangerous closed silted floodgate locks
      p.nearDanger = false;
      let pushX = 0;
      let pushY = 0;
      const dangerRadius = TILE * 1.35;
      for (const g of st.gates) {
        if (g.open) {
          g.surging = false;
          continue;
        }
        g.surgePhase += dt * 1.1;
        g.surging = Math.sin(g.surgePhase) > 0.35;

        const dx = p.x - g.cx;
        const dy = p.y - g.cy;
        const dist = Math.hypot(dx, dy);
        if (dist < dangerRadius && dist > 0.001) {
          p.nearDanger = true;
          const strength = (1 - dist / dangerRadius) * (g.surging ? 46 : 28);
          pushX += (dx / dist) * strength;
          pushY += (dy / dist) * strength;
          // Silted lock detection hazard: surging lock raises alert if player lingers
          if (g.surging) {
            st.alert = Math.min(1, st.alert + dt * 0.55);
            if (Math.random() < 0.12) {
              this._spawnParticle(g.cx, g.cy, "rgba(180, 140, 88, 0.7)", 2.5, 0.45);
            }
          }
        }
      }

      const move = this.input.getMoveVector();
      p.sneaking = this.input.isSneaking();
      let speed = p.sneaking ? PLAYER.sneakSpeed : PLAYER.walkSpeed;
      if (p.nearDanger) {
        speed *= 0.62; // movement restriction near dangerous floodgate
      }

      p.vx = move.x * speed;
      p.vy = move.y * speed;
      p.moving = Math.abs(move.x) > 0.01 || Math.abs(move.y) > 0.01;

      if (p.moving) {
        p.angle = Math.atan2(move.y, move.x);
        p.walkCycle += dt * (p.sneaking ? 7 : 12);
        this._moveWithCollision(p, (p.vx + pushX) * dt, (p.vy + pushY) * dt, PLAYER.radius);

        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = p.sneaking ? 0.42 : 0.27;
          this.audio.playStep(p.sneaking);
          this._spawnParticle(p.x, p.y, "rgba(180,210,230,0.35)", p.sneaking ? 2 : 3, 0.35);
        }
      } else if (pushX !== 0 || pushY !== 0) {
        this._moveWithCollision(p, pushX * dt, pushY * dt, PLAYER.radius);
      }
    }

    _updateCapstans(dt) {
      const st = this.sm.state;
      const p = st.player;
      let nearest = null;
      let bestDist = PLAYER.interactRadius;

      for (const c of st.capstans) {
        c.cranking = false;
        c.lockFlash = Math.max(0, c.lockFlash - dt * 4);
        // Prevent backward slip below locked ratchet notch
        const minLockedSpool = c.lockedNotch / c.totalNotches;
        if (c.spool < minLockedSpool) c.spool = minLockedSpool;

        c.spin += (c.targetSpin - c.spin) * Math.min(1, dt * 10);
        if (c.turned) continue;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = c;
        }
      }

      // Allow mouse click on any capstan to select & operate it remotely
      let mouseCapstan = null;
      if (this.input.mouse.down || this.input.mouse.clicked) {
        for (const c of st.capstans) {
          if (c.turned) continue;
          if (Math.hypot(c.x - this.input.mouse.x, c.y - this.input.mouse.y) <= 32) {
            mouseCapstan = c;
            break;
          }
        }
      }

      const activeCapstan = mouseCapstan || nearest;
      const holdingCrank = this.input.isDown("KeyE") || this.input.isDown("Space") || Boolean(mouseCapstan);

      if (activeCapstan && p.interactTimer <= 0) {
        const pct = Math.round(activeCapstan.spool * 100);
        st.floatingHint =
          activeCapstan.lockedNotch > 0
            ? `[HOLD E / SPACE / CLICK] RATCHET ${activeCapstan.lockedNotch}/${activeCapstan.totalNotches} (${pct}%)`
            : "[HOLD E / SPACE / CLICK] CRANK CAPSTAN";

        if (holdingCrank || this.input.consume("KeyE") || this.input.consume("Space")) {
          activeCapstan.cranking = true;
          activeCapstan.spool = Math.min(1, activeCapstan.spool + dt * 1.15);
          p.angle = Math.atan2(activeCapstan.y - p.y, activeCapstan.x - p.x);

          // Advance in controlled ratchet increments & lock each tooth
          const nextNotch = Math.floor(activeCapstan.spool * activeCapstan.totalNotches);
          if (nextNotch > activeCapstan.lockedNotch) {
            activeCapstan.lockedNotch = nextNotch;
            activeCapstan.targetSpin = (activeCapstan.lockedNotch / activeCapstan.totalNotches) * Math.PI * 2;
            activeCapstan.lockFlash = 1;
            st.shake = Math.max(st.shake, 0.14);
            this.audio.playRatchetClick(activeCapstan.lockedNotch);
            for (let i = 0; i < 4; i++) {
              this._spawnParticle(activeCapstan.x, activeCapstan.y, "#f4c673", 2, 0.25);
            }
          }

          if (activeCapstan.spool >= 1) {
            activeCapstan.turned = true;
            activeCapstan.cranking = false;
            p.interactTimer = 0.22;
            p.interactTarget = activeCapstan;
            st.valvesTurned += 1;
            st.shake = 0.45;
            this.audio.playCrank();

            for (let i = 0; i < 8; i++) {
              this._spawnParticle(activeCapstan.x, activeCapstan.y, "#3fc4b4", 2.5, 0.45);
            }

            for (const gid of activeCapstan.gateIds) {
              const gate = st.gates.find((g) => g.id === gid);
              if (gate) {
                gate.open = true;
                for (let i = 0; i < 10; i++) {
                  this._spawnParticle(gate.cx, gate.cy, "#3fc4b4", 3 + Math.random() * 2, 0.65);
                }
              }
            }

            if (st.valvesTurned >= st.totalValves) {
              st.exit.open = true;
            }
            st.floatingHint = "";
          }
        }
      } else {
        st.floatingHint = "";
      }
    }

    _updateWaterCurrent(dt) {
      const cur = this.sm.state.current;
      cur.phase += dt * 0.22;
      // Shifting delta tide angle and strength
      cur.angle = Math.sin(cur.phase) * 0.85;
      cur.strength = 0.75 + 0.55 * (0.5 + 0.5 * Math.sin(cur.phase * 1.7 + 1.1));
      cur.x = Math.cos(cur.angle) * cur.strength;
      cur.y = Math.sin(cur.angle) * cur.strength;
    }

    _updateBarges(dt) {
      const st = this.sm.state;
      const cur = st.current;
      for (const b of st.barges) {
        const cap = st.capstans.find((c) => c.id === b.capstanId);
        b.pulling = Boolean(cap && cap.turned);

        // 1. Water current force (local base + shifting delta current)
        let fx = (b.currentX || 0) * cur.strength + cur.x * 16;
        let fy = (b.currentY || 0) * cur.strength + cur.y * 16;

        // 2. Chain pulling force proportional to capstan spool / lock
        b.chainTension = 0;
        if (cap && (cap.spool > 0 || cap.turned)) {
          const pullStrength = cap.turned ? 1 : cap.spool;
          const dx = b.targetX - b.x;
          const dy = b.targetY - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 3) {
            const k = 2.8 * pullStrength; // chain tension stiffness
            fx += dx * k;
            fy += dy * k;
            b.chainTension = Math.min(1, (dist / 140) * pullStrength);
            b.pulling = true;
          }
        }

        // 3. Inertia (F = ma) & water drag
        const invMass = 1 / (b.mass || 2.8);
        b.vx += fx * invMass * dt;
        b.vy += fy * invMass * dt;

        const drag = Math.exp(-2.1 * dt);
        b.vx *= drag;
        b.vy *= drag;

        // 4. Integrate with wall / gate collisions & hard canal boundaries
        const r = Math.min(b.w, b.h) * 0.45;
        const nx = b.x + b.vx * dt;
        if (this._bargeCollides(nx, b.y, r)) {
          b.vx *= -0.35;
        } else {
          b.x = Math.max(TILE + r, Math.min((COLS - 1) * TILE - r, nx));
        }

        const ny = b.y + b.vy * dt;
        if (this._bargeCollides(b.x, ny, r)) {
          b.vy *= -0.35;
        } else {
          b.y = Math.max(TILE + r, Math.min((ROWS - 1) * TILE - r, ny));
        }

        // 5. Angled bumper wall rebounds (indirect redirection)
        for (const bmp of st.level.bumpers || []) {
          const x1 = bmp.x1 * TILE;
          const y1 = bmp.y1 * TILE;
          const x2 = bmp.x2 * TILE;
          const y2 = bmp.y2 * TILE;
          const sx = x2 - x1;
          const sy = y2 - y1;
          const lenSq = sx * sx + sy * sy || 1;
          const t = Math.max(0, Math.min(1, ((b.x - x1) * sx + (b.y - y1) * sy) / lenSq));
          const cx = x1 + sx * t;
          const cy = y1 + sy * t;
          const dx = b.x - cx;
          const dy = b.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < r && dist > 0.001) {
            const nxrm = dx / dist;
            const nyrm = dy / dist;
            // Push out of bumper
            b.x = cx + nxrm * r;
            b.y = cy + nyrm * r;
            // Reflect velocity if moving into bumper
            const vn = b.vx * nxrm + b.vy * nyrm;
            if (vn < 0) {
              const restitution = 0.85;
              b.vx -= (1 + restitution) * vn * nxrm;
              b.vy -= (1 + restitution) * vn * nyrm;
              this.audio.playCollision(Math.min(1, Math.abs(vn) / 60));
              this._spawnParticle(cx, cy, "#f4c673", 2.5, 0.3);
            }
          }
        }

        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 1.2) {
          const targetAngle = Math.atan2(b.vy, b.vx);
          const diff = this._normalizeAngle(targetAngle - b.angle);
          b.angle += diff * Math.min(1, dt * 3.5);
        }
      }

      // 6. Barge-vs-Barge collision resolution (prevent overlap & exchange momentum)
      const list = st.barges;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          const ra = Math.min(a.w, a.h) * 0.45;
          const rb = Math.min(b.w, b.h) * 0.45;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = ra + rb;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const restitution = 0.55;
              const jImp = (-(1 + restitution) * vn) / (1 / (a.mass || 2.8) + 1 / (b.mass || 2.8));
              a.vx -= (jImp * nx) / (a.mass || 2.8);
              a.vy -= (jImp * ny) / (a.mass || 2.8);
              b.vx += (jImp * nx) / (b.mass || 2.8);
              b.vy += (jImp * ny) / (b.mass || 2.8);
            }
          }
        }
      }

      // 7. Player-vs-Barge separation & Win/Lose barge condition checks
      const p = st.player;
      for (const b of list) {
        const rb = Math.min(b.w, b.h) * 0.45;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minDist = PLAYER.radius + rb;
        if (dist < minDist && dist > 0.001) {
          p.x = b.x + (dx / dist) * minDist;
          p.y = b.y + (dy / dist) * minDist;
        }

        // Lose condition: Barge enters prohibited closed silted floodgate lock
        for (const g of st.gates) {
          if (g.open) continue;
          if (g.surging && Math.hypot(b.x - g.cx, b.y - g.cy) < rb + TILE * 0.65) {
            st.failTitle = "FLOODGATE BREACH";
            st.failReason = "A barge entered a prohibited surging floodgate lock.";
            this.audio.playCaught();
            this.sm.setMode(STATES.CAUGHT);
            return;
          }
        }

        // Lose condition: Critical chain failure (sustained extreme tension)
        if (b.chainTension > 0.96 && Math.hypot(b.vx, b.vy) < 4) {
          b.overloadTime = (b.overloadTime || 0) + dt;
          if (b.overloadTime > 3.5) {
            st.failTitle = "CHAIN FAILURE";
            st.failReason = "Anchor chain snapped under critical overload tension.";
            this.audio.playCaught();
            this.sm.setMode(STATES.CAUGHT);
            return;
          }
        } else {
          b.overloadTime = Math.max(0, (b.overloadTime || 0) - dt);
        }

        // Track barge delivery to target destination
        if (!b.delivered && Math.hypot(b.x - b.targetX, b.y - b.targetY) < 28) {
          b.delivered = true;
          this._spawnParticle(b.targetX, b.targetY, "#4cc98d", 3.5, 0.7);
        }
      }

      // Open exit hatch automatically when all barges are delivered or all capstans locked
      if (list.length > 0 && list.every((bg) => bg.delivered)) {
        st.exit.open = true;
      }
    }

    _bargeCollides(x, y, r) {
      const minC = Math.floor((x - r) / TILE);
      const maxC = Math.floor((x + r) / TILE);
      const minR = Math.floor((y - r) / TILE);
      const maxR = Math.floor((y + r) / TILE);
      for (let row = minR; row <= maxR; row++) {
        for (let col = minC; col <= maxC; col++) {
          if (this._isSolidAt(col, row, false)) return true;
        }
      }
      return false;
    }

    _updateSentries(dt, checkSight) {
      const st = this.sm.state;
      const p = st.player;
      let anySeeing = false;

      for (const s of st.sentries) {
        if (s.continuous) {
          s.angle += s.speed * dt;
        } else {
          s.angle += s.speed * s.dir * dt;
          if (s.angle >= s.sweepMax) {
            s.angle = s.sweepMax;
            s.dir = -1;
          } else if (s.angle <= s.sweepMin) {
            s.angle = s.sweepMin;
            s.dir = 1;
          }
        }

        s.seeing = false;
        if (!checkSight) continue;

        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= s.range) {
          const toPlayer = Math.atan2(dy, dx);
          const diff = Math.abs(this._normalizeAngle(toPlayer - s.angle));
          if (diff <= s.fov / 2) {
            const hit = this.castRay(s.x, s.y, toPlayer, dist);
            if (Math.hypot(hit.x - s.x, hit.y - s.y) >= dist - 6) {
              s.seeing = true;
              anySeeing = true;
            }
          }
        }
      }

      if (!checkSight) return;

      if (anySeeing) {
        const wasZero = st.alert < 0.05;
        const factor = p.sneaking ? STEALTH.sneakDetectionFactor : 1;
        st.alert = Math.min(1, st.alert + STEALTH.alertGainPerSec * factor * dt);
        if (wasZero) this.audio.playAlert();
        if (st.alert >= 1) {
          st.shake = 1;
          this.audio.playCaught();
          this.sm.setMode(STATES.CAUGHT);
        }
      } else {
        st.alert = Math.max(0, st.alert - STEALTH.alertDecayPerSec * dt);
      }
    }

    _checkExit() {
      const st = this.sm.state;
      if (!st.exit.open) return;
      const d = Math.hypot(st.player.x - st.exit.x, st.player.y - st.exit.y);
      if (d < 26) {
        this.audio.playWin();
        if (st.levelIndex >= LEVELS.length - 1) {
          this.sm.setMode(STATES.VICTORY);
        } else {
          this.sm.setMode(STATES.LEVEL_COMPLETE);
        }
      }
    }

    _updateParticles(dt) {
      const list = this.sm.state.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) list.splice(i, 1);
      }
    }

    _spawnParticle(x, y, color, size, life) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * 34;
      this.sm.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        size,
        life,
        maxLife: life
      });
    }

    _isSolidAt(col, row, blockWater) {
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return true;
      const t = this.sm.state.level.grid[row][col];
      if (t === TILES.WALL || t === TILES.CRATE || t === TILES.TURBINE) return true;
      if (blockWater && t === TILES.WATER) return true;
      for (const g of this.sm.state.gates) {
        if (!g.open && g.col === col && g.row === row) return true;
      }
      return false;
    }

    _moveWithCollision(entity, dx, dy, r) {
      const nx = entity.x + dx;
      if (!this._collidesCircle(nx, entity.y, r)) entity.x = nx;
      const ny = entity.y + dy;
      if (!this._collidesCircle(entity.x, ny, r)) entity.y = ny;
    }

    _collidesCircle(x, y, r) {
      const minC = Math.floor((x - r) / TILE);
      const maxC = Math.floor((x + r) / TILE);
      const minR = Math.floor((y - r) / TILE);
      const maxR = Math.floor((y + r) / TILE);
      for (let row = minR; row <= maxR; row++) {
        for (let col = minC; col <= maxC; col++) {
          if (this._isSolidAt(col, row, true)) return true;
        }
      }
      return false;
    }

    castRay(ox, oy, angle, maxDist) {
      const step = 4;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let d = step; d <= maxDist; d += step) {
        const px = ox + cos * d;
        const py = oy + sin * d;
        const col = Math.floor(px / TILE);
        const row = Math.floor(py / TILE);
        if (this._isSolidAt(col, row, false)) {
          return { x: px, y: py };
        }
      }
      return { x: ox + cos * maxDist, y: oy + sin * maxDist };
    }

    _normalizeAngle(a) {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    }
  }

  global.HCGameEngine = GameEngine;
})(window);
