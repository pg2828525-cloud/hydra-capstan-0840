(function (global) {
  "use strict";

  const { TILE, COLS, ROWS, WIDTH, HEIGHT, TILES, COLORS, STEALTH } = global.HCConfig;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = 1;
      this.resize();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = WIDTH * this.dpr;
      this.canvas.height = HEIGHT * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(state, timeSec, castRay) {
      const ctx = this.ctx;
      ctx.save();

      if (state.shake > 0) {
        const mag = state.shake * 5;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this._drawFloorAndTiles(ctx, state, timeSec);
      this._drawConduits(ctx, state);
      this._drawBumpers(ctx, state);
      this._drawBarges(ctx, state, timeSec);
      this._drawExit(ctx, state, timeSec);
      this._drawGates(ctx, state);
      this._drawCapstans(ctx, state, timeSec);
      this._drawVisionCones(ctx, state, castRay);
      this._drawSentries(ctx, state, timeSec);
      this._drawPlayer(ctx, state, timeSec);
      this._drawParticles(ctx, state);
      this._drawPrompt(ctx, state);
      this._drawVignette(ctx, state);

      ctx.restore();
    }

    _drawFloorAndTiles(ctx, state, t) {
      const grid = state.level.grid;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = c * TILE;
          const y = r * TILE;
          const tile = grid[r][c];

          // Base floor
          ctx.fillStyle = (r + c) % 2 === 0 ? COLORS.floorA : COLORS.floorB;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = COLORS.gridLine;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);

          if (tile === TILES.WALL) {
            ctx.fillStyle = COLORS.wallFace;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = COLORS.wallTop;
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 10);
            ctx.fillStyle = COLORS.wallTopInner;
            ctx.fillRect(x + 6, y + 5, TILE - 12, TILE - 16);
            ctx.strokeStyle = COLORS.wallBorder;
            ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3);
            if ((r * 7 + c * 13) % 5 === 0) {
              ctx.fillStyle = COLORS.wallMoss;
              ctx.fillRect(x + 4, y + TILE - 11, 10, 5);
            }
          } else if (tile === TILES.WATER || tile === TILES.TURBINE) {
            ctx.fillStyle = COLORS.waterDeep;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = COLORS.waterMid;
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

            // Drifting current streaks aligned with active water current direction
            const cur = state.current || { angle: 0, strength: 1, x: 1, y: 0 };
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.clip();
            ctx.strokeStyle = COLORS.waterCurrent;
            ctx.lineWidth = 1.4;
            const drift = (t * 24 * cur.strength + c * 11 + r * 17) % (TILE + 16);
            const ox = x + TILE / 2 + (drift - TILE / 2) * cur.x;
            const oy = y + TILE / 2 + (drift - TILE / 2) * cur.y;
            ctx.beginPath();
            ctx.moveTo(ox - cur.x * 7, oy - cur.y * 7);
            ctx.lineTo(ox + cur.x * 7, oy + cur.y * 7);
            ctx.stroke();
            ctx.restore();

            if (tile === TILES.TURBINE) {
              ctx.save();
              ctx.translate(x + TILE / 2, y + TILE / 2);
              ctx.rotate(t * 1.4);
              ctx.strokeStyle = COLORS.capstanOff;
              ctx.lineWidth = 3;
              for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI) / 3;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
                ctx.stroke();
              }
              ctx.beginPath();
              ctx.arc(0, 0, 16, 0, Math.PI * 2);
              ctx.strokeStyle = COLORS.bridgeRail;
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();
            }
          } else if (tile === TILES.BRIDGE) {
            ctx.fillStyle = COLORS.waterDeep;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = COLORS.bridgeDeck;
            ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
            ctx.strokeStyle = COLORS.bridgePlank;
            ctx.lineWidth = 1.5;
            for (let px = x + 8; px < x + TILE - 4; px += 8) {
              ctx.beginPath();
              ctx.moveTo(px, y + 4);
              ctx.lineTo(px, y + TILE - 4);
              ctx.stroke();
            }
            ctx.strokeStyle = COLORS.bridgeRail;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 2, y + 4);
            ctx.lineTo(x + TILE - 2, y + 4);
            ctx.moveTo(x + 2, y + TILE - 4);
            ctx.lineTo(x + TILE - 2, y + TILE - 4);
            ctx.stroke();
          } else if (tile === TILES.GRATE) {
            ctx.fillStyle = COLORS.grateBg;
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = COLORS.grateBar;
            ctx.lineWidth = 2;
            for (let gx = x + 8; gx < x + TILE - 4; gx += 8) {
              ctx.beginPath();
              ctx.moveTo(gx, y + 4);
              ctx.lineTo(gx, y + TILE - 4);
              ctx.stroke();
            }
            ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
          } else if (tile === TILES.CRATE) {
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.fillRect(x + 8, y + 10, TILE - 12, TILE - 12);
            ctx.fillStyle = COLORS.crate;
            ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
            ctx.strokeStyle = COLORS.crateTrim;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
            ctx.beginPath();
            ctx.moveTo(x + 6, y + 6);
            ctx.lineTo(x + TILE - 6, y + TILE - 6);
            ctx.moveTo(x + TILE - 6, y + 6);
            ctx.lineTo(x + 6, y + TILE - 6);
            ctx.stroke();
          }
        }
      }
    }

    _drawConduits(ctx, state) {
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 2.5;
      for (const cap of state.capstans) {
        ctx.strokeStyle = cap.turned ? COLORS.conduitOn : COLORS.conduitOff;
        for (const gid of cap.gateIds) {
          const gate = state.gates.find((g) => g.id === gid);
          if (!gate) continue;
          ctx.beginPath();
          ctx.moveTo(cap.x, cap.y);
          ctx.lineTo(gate.cx, cap.y);
          ctx.lineTo(gate.cx, gate.cy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawBumpers(ctx, state) {
      const bumpers = state.level.bumpers || [];
      for (const bmp of bumpers) {
        const x1 = bmp.x1 * TILE;
        const y1 = bmp.y1 * TILE;
        const x2 = bmp.x2 * TILE;
        const y2 = bmp.y2 * TILE;
        ctx.save();
        ctx.lineCap = "round";
        // Shadow
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 3);
        ctx.lineTo(x2, y2 + 3);
        ctx.stroke();

        // Heavy iron bumper rail
        ctx.strokeStyle = "#3c4b57";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Brass deflector face
        ctx.strokeStyle = "#e0a64b";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawBarges(ctx, state, t) {
      for (const b of state.barges || []) {
        const cap = state.capstans.find((c) => c.id === b.capstanId);

        // Anchor / pulling chain with dynamic slack, tension, visual links & attachment points
        if (cap) {
          const bowX = b.x + Math.cos(b.angle) * (b.w / 2 - 2);
          const bowY = b.y + Math.sin(b.angle) * (b.w / 2 - 2);
          const tension = Math.max(0, Math.min(1, b.chainTension || 0));
          const slack = (1 - tension) * 18;
          const midX = (cap.x + bowX) / 2;
          const midY = (cap.y + bowY) / 2 + slack;

          ctx.save();
          // Shadow under chain
          ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cap.x, cap.y + 3);
          ctx.quadraticCurveTo(midX, midY + 4, bowX, bowY + 3);
          ctx.stroke();

          // Individual chain links along quadratic curve
          const dist = Math.hypot(bowX - cap.x, bowY - cap.y);
          const linkCount = Math.max(5, Math.floor(dist / 10));
          for (let i = 0; i <= linkCount; i++) {
            const u = i / linkCount;
            const iu = 1 - u;
            const lx = iu * iu * cap.x + 2 * iu * u * midX + u * u * bowX;
            const ly = iu * iu * cap.y + 2 * iu * u * midY + u * u * bowY;

            // Tangent angle
            const tx = 2 * iu * (midX - cap.x) + 2 * u * (bowX - midX);
            const ty = 2 * iu * (midY - cap.y) + 2 * u * (bowY - midY);
            const la = Math.atan2(ty, tx);

            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(la);
            ctx.strokeStyle = tension > 0.55 ? "#e8b456" : tension > 0.15 ? "#c9923c" : "#80909e";
            ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 4.2, i % 2 === 0 ? 2.1 : 1.2, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Attachment point shackles (capstan drum + barge bow cleat)
          ctx.fillStyle = b.pulling ? "#f4c673" : "#78858f";
          ctx.beginPath();
          ctx.arc(cap.x, cap.y, 3.2, 0, Math.PI * 2);
          ctx.arc(bowX, bowY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Barge hull
        ctx.save();
        const bob = Math.sin(t * 2.1 + b.x * 0.03) * 1.1;
        ctx.translate(b.x, b.y + bob);
        ctx.rotate(b.angle);

        const hw = b.w / 2;
        const hh = b.h / 2;

        // Water wake ripple
        ctx.strokeStyle = "rgba(176, 232, 238, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-hw - 3, -hh - 3, b.w + 6, b.h + 6, 6);
        ctx.stroke();

        // Outer iron hull
        ctx.fillStyle = "#262d33";
        ctx.strokeStyle = "#5d6a75";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, b.w, b.h, 5);
        ctx.fill();
        ctx.stroke();

        // Timber cargo deck
        ctx.fillStyle = "#4d3c2b";
        ctx.fillRect(-hw + 4, -hh + 3, b.w - 8, b.h - 6);

        // Brass bow bumper
        ctx.fillStyle = b.pulling ? "#3fc4b4" : "#c9923c";
        ctx.fillRect(hw - 4, -hh + 4, 3, b.h - 8);

        ctx.restore();
      }
    }

    _drawGates(ctx, state) {
      for (const g of state.gates) {
        const x = g.col * TILE;
        const y = g.row * TILE;
        if (g.open) {
          ctx.fillStyle = COLORS.gateOpen;
          ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
          ctx.strokeStyle = "rgba(63, 196, 180, 0.55)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 5, TILE - 10, TILE - 10);
        } else {
          // Subtle danger zone halo around closed silted floodgate lock
          ctx.save();
          ctx.strokeStyle = g.surging ? "rgba(255, 110, 64, 0.72)" : "rgba(226, 83, 83, 0.28)";
          ctx.lineWidth = g.surging ? 2.2 : 1.5;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(g.cx, g.cy, TILE * (g.surging ? 1.32 : 1.22), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = g.surging ? "#783123" : COLORS.gateClosed;
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = g.surging ? "#ff944d" : "#d9895b";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
          // Silt accumulation corners
          ctx.fillStyle = "rgba(130, 108, 72, 0.55)";
          ctx.fillRect(x + 4, y + TILE - 10, 12, 6);
          ctx.fillRect(x + TILE - 14, y + 4, 10, 5);
          // Hazard stripes
          ctx.beginPath();
          ctx.moveTo(x + 8, y + TILE - 8);
          ctx.lineTo(x + TILE - 8, y + 8);
          ctx.moveTo(x + 8, y + TILE / 2);
          ctx.lineTo(x + TILE / 2, y + 8);
          ctx.moveTo(x + TILE / 2, y + TILE - 8);
          ctx.lineTo(x + TILE - 8, y + TILE / 2);
          ctx.stroke();
        }
      }
    }

    _drawCapstans(ctx, state, t) {
      for (const c of state.capstans) {
        ctx.save();
        ctx.translate(c.x, c.y);

        // Glow ring
        ctx.beginPath();
        ctx.arc(0, 0, 20 + Math.sin(t * 3.5) * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = c.turned ? "rgba(63, 196, 180, 0.16)" : "rgba(224, 166, 75, 0.14)";
        ctx.fill();

        // Reel-in spool progress arc
        if (c.spool > 0 && !c.turned) {
          ctx.beginPath();
          ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c.spool);
          ctx.strokeStyle = c.lockFlash > 0.2 ? "#ffffff" : "#f4c673";
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Ratchet tooth markers (controlled lock increments)
        const total = c.totalNotches || 6;
        for (let i = 0; i < total; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / total;
          const locked = i < (c.lockedNotch || 0) || c.turned;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, locked ? 2.6 : 1.7, 0, Math.PI * 2);
          ctx.fillStyle = locked ? (c.turned ? "#3fc4b4" : "#f4c673") : "rgba(180,200,220,0.35)";
          ctx.fill();
        }

        // Fixed ratchet pawl indicator at 12 o'clock
        ctx.fillStyle = c.lockFlash > 0.2 ? "#3fc4b4" : "#d9895b";
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(-3.5, -24);
        ctx.lineTo(3.5, -24);
        ctx.closePath();
        ctx.fill();

        ctx.rotate(c.spin);

        // Spokes
        ctx.strokeStyle = c.turned ? COLORS.capstanOn : COLORS.capstanOff;
        ctx.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -15, Math.sin(a) * -15);
          ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
          ctx.stroke();
        }

        // Hub
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#18232d";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawExit(ctx, state, t) {
      const { x, y, open } = state.exit;
      ctx.save();
      ctx.translate(x, y);
      const pulse = Math.sin(t * 4) * 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + (open ? pulse : 0), 0, Math.PI * 2);
      ctx.fillStyle = open ? "rgba(76, 201, 141, 0.2)" : "rgba(66, 82, 97, 0.22)";
      ctx.fill();

      ctx.strokeStyle = open ? COLORS.exitOpen : COLORS.exitLocked;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = open ? COLORS.exitOpen : COLORS.exitLocked;
      ctx.font = "bold 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(open ? "EXIT" : "LOCK", 0, 0.5);
      ctx.restore();
    }

    _drawVisionCones(ctx, state, castRay) {
      const rays = STEALTH.coneRays;
      for (const s of state.sentries) {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        for (let i = 0; i <= rays; i++) {
          const frac = i / rays;
          const a = s.angle - s.fov / 2 + frac * s.fov;
          const hit = castRay(s.x, s.y, a, s.range);
          ctx.lineTo(hit.x, hit.y);
        }
        ctx.closePath();
        ctx.fillStyle = s.seeing ? COLORS.coneAlert : COLORS.coneIdle;
        ctx.fill();
        ctx.strokeStyle = s.seeing ? "rgba(255, 110, 90, 0.5)" : "rgba(226, 174, 83, 0.26)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    _drawSentries(ctx, state, t) {
      for (const s of state.sentries) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);

        // Turret base
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.sentryBody;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = s.seeing ? COLORS.sentryAlert : "#5d5a68";
        ctx.stroke();

        // Hydra snout
        ctx.fillStyle = "#3c3944";
        ctx.fillRect(4, -5, 15, 10);

        // Glowing eye
        ctx.beginPath();
        ctx.arc(8, 0, 4.2 + (s.seeing ? Math.sin(t * 24) * 1.2 : 0), 0, Math.PI * 2);
        ctx.fillStyle = s.seeing ? COLORS.sentryAlert : COLORS.sentryCore;
        ctx.fill();

        ctx.restore();
      }
    }

    _drawPlayer(ctx, state, t) {
      const p = state.player;
      ctx.save();
      ctx.translate(p.x, p.y);

      // Danger zone ring near closed floodgates
      if (p.nearDanger) {
        ctx.beginPath();
        ctx.arc(0, 0, 22 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(226, 83, 83, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Sneak ring
      if (p.sneaking) {
        ctx.beginPath();
        ctx.arc(0, 0, 19 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(63, 196, 180, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.rotate(p.angle);

      const swing = p.moving ? Math.sin(p.walkCycle) * 4.5 : 0;
      const reach = p.interactTimer > 0 ? 7 + Math.sin((0.42 - p.interactTimer) * 28) * 3 : 0;

      // Shadow
      ctx.beginPath();
      ctx.arc(-2, 3, 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fill();

      // Animated arms / hands
      ctx.fillStyle = "#c9d6e0";
      ctx.beginPath();
      ctx.arc(4 + reach + swing * 0.5, -10, 3.6, 0, Math.PI * 2);
      ctx.arc(4 + reach - swing * 0.5, 10, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Cloak body
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = p.sneaking ? "#215a56" : COLORS.playerCloak;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.sneaking ? COLORS.playerSneak : COLORS.player;
      ctx.stroke();

      // Operator brass helmet / visor
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(2, -5);
      ctx.lineTo(2, 5);
      ctx.closePath();
      ctx.fillStyle = p.interactTimer > 0 ? "#3fc4b4" : (p.sneaking ? COLORS.playerSneak : COLORS.accentBright);
      ctx.fill();

      ctx.restore();
    }

    _drawParticles(ctx, state) {
      for (const pt of state.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawPrompt(ctx, state) {
      if (!state.floatingHint) return;
      const p = state.player;
      ctx.save();
      ctx.font = "bold 11px ui-monospace, monospace";
      const text = state.floatingHint;
      const w = ctx.measureText(text).width + 14;
      const x = p.x - w / 2;
      const y = p.y - 34;

      ctx.fillStyle = "rgba(10, 18, 26, 0.88)";
      ctx.strokeStyle = "rgba(224, 166, 75, 0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 20, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f4c673";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, p.x, y + 10.5);
      ctx.restore();
    }

    _drawVignette(ctx, state) {
      const grad = ctx.createRadialGradient(
        WIDTH / 2,
        HEIGHT / 2,
        HEIGHT * 0.32,
        WIDTH / 2,
        HEIGHT / 2,
        WIDTH * 0.65
      );
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(
        1,
        state.alert > 0.2
          ? `rgba(120, 20, 20, ${0.28 + state.alert * 0.35})`
          : "rgba(0, 6, 12, 0.48)"
      );
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  global.HCRenderer = Renderer;
})(window);
