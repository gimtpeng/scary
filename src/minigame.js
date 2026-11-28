export class MazeMinigame {
  constructor(canvas, popupLayer, audio, i18n, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.popupLayer = popupLayer;
    this.audio = audio;
    this.i18n = i18n;
    this.callbacks = callbacks;

    this.width = canvas.width;
    this.height = canvas.height;
    this.stage = 1;
    this.isDream = false;
    this.day = 1;
    this.focused = false;
    this.activePopups = 0;
    this.popupTimer = 5;
    this.glitchTimer = 0;
    this.statusText = "";
    this.statusTimer = 0;
    this.dreamExitMoved = false;

    this.keys = {};
    this.player = { x: 46, y: 220, r: 9 };
    this.exit = { x: 575, y: 220, w: 38, h: 52 };
    this.walls = [];

    this._buildStage(1);
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (!this.focused) return;
      this.keys[e.code] = true;
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    this.canvas.addEventListener("mousemove", (e) => {
      if (!this.focused || this.statusTimer > 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * this.width;
      const my = ((e.clientY - rect.top) / rect.height) * this.height;
      // Smoothly move towards cursor with capped step to prevent wall tunneling
      const dx = mx - this.player.x;
      const dy = my - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, 9);
        this._movePlayer((dx / dist) * step, (dy / dist) * step);
      }
    });
  }

  configure(day, isDream) {
    this.day = day;
    this.isDream = isDream;
    this.stage = 1;
    this.clearPopups();
    this.popupTimer = Math.max(2.6, 6.2 - day * 0.7);
    this._buildStage(this.stage);
  }

  setFocused(focused) {
    this.focused = focused;
    if (!focused) {
      this.keys = {};
    }
  }

  clearPopups() {
    this.popupLayer.innerHTML = "";
    this.activePopups = 0;
  }

  _buildStage(stageNum) {
    this.dreamExitMoved = false;
    this.player = { x: 44, y: 220, r: 9 };
    this.exit = { x: 572, y: 194, w: 42, h: 52 };

    // Outer border walls
    const t = 14;
    const base = [
      { x: 0, y: 0, w: this.width, h: t },
      { x: 0, y: this.height - t, w: this.width, h: t },
      { x: 0, y: 0, w: t, h: this.height },
      { x: this.width - t, y: 0, w: t, h: this.height }
    ];

    const layouts = [
      // Stage 1
      [
        { x: 130, y: 14, w: 22, h: 270 },
        { x: 255, y: 145, w: 22, h: 281 },
        { x: 380, y: 14, w: 22, h: 285 },
        { x: 495, y: 130, w: 22, h: 296 }
      ],
      // Stage 2
      [
        { x: 110, y: 120, w: 20, h: 306 },
        { x: 210, y: 14, w: 20, h: 310 },
        { x: 315, y: 115, w: 20, h: 311 },
        { x: 420, y: 14, w: 20, h: 310 },
        { x: 515, y: 140, w: 20, h: 286 },
        { x: 210, y: 190, w: 65, h: 18 }
      ],
      // Stage 3
      [
        { x: 100, y: 14, w: 18, h: 165 },
        { x: 100, y: 255, w: 18, h: 171 },
        { x: 195, y: 90, w: 18, h: 260 },
        { x: 290, y: 14, w: 18, h: 295 },
        { x: 385, y: 125, w: 18, h: 301 },
        { x: 475, y: 14, w: 18, h: 310 },
        { x: 290, y: 210, w: 60, h: 18 },
        { x: 475, y: 220, w: 65, h: 18 }
      ]
    ];

    const chosen = layouts[(stageNum - 1) % layouts.length];
    this.walls = [...base, ...chosen];
  }

  _movePlayer(dx, dy) {
    this.player.x += dx;
    this.player.y += dy;

    // Dream anomaly: exit teleports once when player gets near
    if (this.isDream && !this.dreamExitMoved) {
      const distToExit = Math.hypot(
        this.player.x - (this.exit.x + this.exit.w / 2),
        this.player.y - (this.exit.y + this.exit.h / 2)
      );
      if (distToExit < 95) {
        this.dreamExitMoved = true;
        this.exit.y = this.exit.y > 200 ? 36 : 345;
        this.glitchTimer = 0.45;
        this.audio.playGlitch();
      }
    }

    // Check wall collision
    for (const w of this.walls) {
      if (this._circleRectCollide(this.player, w)) {
        this._onWallHit();
        return;
      }
    }

    // Check exit reached
    if (this._circleRectCollide(this.player, this.exit)) {
      this._onStageClear();
    }
  }

  _circleRectCollide(c, r) {
    const cx = Math.max(r.x, Math.min(c.x, r.x + r.w));
    const cy = Math.max(r.y, Math.min(c.y, r.y + r.h));
    const dx = c.x - cx;
    const dy = c.y - cy;
    return dx * dx + dy * dy < c.r * c.r;
  }

  _onWallHit() {
    if (this.isDream) {
      this.glitchTimer = 0.85;
      this.statusText = this.i18n.t("minigame_dream_hit");
      this.statusTimer = 1.05;
      this.audio.playGlitch();
      if (Math.random() < 0.45) {
        this.spawnPopup(true);
      }
    } else {
      this.statusText = this.i18n.t("minigame_gameover");
      this.statusTimer = 0.75;
      this.audio.playPopup(false);
    }
    this.player.x = 44;
    this.player.y = 220;
  }

  _onStageClear() {
    this.stage += 1;
    this.statusText = this.i18n.t("minigame_clear");
    this.statusTimer = 0.8;
    this._buildStage(this.stage);
    if (this.callbacks.onStageClear) {
      this.callbacks.onStageClear(this.stage - 1);
    }
  }

  spawnPopup(forceCorrupted = false) {
    if (this.activePopups >= 3) return;
    const corrupted = forceCorrupted || (this.isDream && Math.random() < 0.68);
    const titles = this.i18n.t("popup_titles");
    const msgs = this.i18n.t("popup_messages");
    const title = titles[Math.floor(Math.random() * titles.length)];
    const msg = msgs[Math.floor(Math.random() * msgs.length)];

    const el = document.createElement("div");
    el.className = `horror-popup ${corrupted ? "corrupted" : ""}`;
    el.style.left = `${40 + Math.random() * 290}px`;
    el.style.top = `${30 + Math.random() * 220}px`;

    el.innerHTML = `
      <div class="horror-popup-bar">
        <span>${title}</span>
        <button class="horror-popup-close">X</button>
      </div>
      <div class="horror-popup-body">
        <div>${msg}</div>
        <button class="horror-popup-ok">OK</button>
      </div>
    `;

    const closePopup = () => {
      if (!el.parentNode) return;
      el.remove();
      this.activePopups = Math.max(0, this.activePopups - 1);
      if (this.callbacks.onPopupClosed) {
        this.callbacks.onPopupClosed(corrupted);
      }
    };

    el.querySelector(".horror-popup-close").addEventListener("click", closePopup);
    el.querySelector(".horror-popup-ok").addEventListener("click", closePopup);

    this.popupLayer.appendChild(el);
    this.activePopups += 1;
    this.audio.playPopup(corrupted);
    if (corrupted) {
      this.glitchTimer = 0.35;
    }
  }

  update(dt) {
    if (this.glitchTimer > 0) this.glitchTimer = Math.max(0, this.glitchTimer - dt);
    if (this.statusTimer > 0) this.statusTimer = Math.max(0, this.statusTimer - dt);

    if (this.focused && this.statusTimer <= 0) {
      const speed = 210 * dt;
      let dx = 0;
      let dy = 0;
      if (this.keys["KeyW"] || this.keys["ArrowUp"]) dy -= speed;
      if (this.keys["KeyS"] || this.keys["ArrowDown"]) dy += speed;
      if (this.keys["KeyA"] || this.keys["ArrowLeft"]) dx -= speed;
      if (this.keys["KeyD"] || this.keys["ArrowRight"]) dx += speed;
      if (dx !== 0 || dy !== 0) {
        this._movePlayer(dx, dy);
      }

      // Periodic horror popups while playing
      this.popupTimer -= dt;
      if (this.popupTimer <= 0) {
        const baseInterval = Math.max(3.2, 8.5 - this.day * 0.9);
        this.popupTimer = baseInterval + Math.random() * 3.5;
        if (this.isDream || Math.random() < 0.45) {
          this.spawnPopup(false);
        }
      }
    }

    this.render();
  }

  render() {
    const ctx = this.ctx;
    const glitching = this.glitchTimer > 0;

    // Background
    ctx.fillStyle = glitching ? "#1c0407" : "#070b10";
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle grid
    ctx.strokeStyle = glitching ? "rgba(255,40,60,0.12)" : "rgba(56,226,124,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Walls
    ctx.fillStyle = glitching ? "#a31826" : "#223344";
    ctx.strokeStyle = glitching ? "#ff4757" : "#447799";
    ctx.lineWidth = 2;
    for (const w of this.walls) {
      const ox = glitching ? (Math.random() - 0.5) * 6 : 0;
      ctx.fillRect(w.x + ox, w.y, w.w, w.h);
      ctx.strokeRect(w.x + ox, w.y, w.w, w.h);
    }

    // Exit zone
    ctx.fillStyle = this.isDream && this.dreamExitMoved ? "rgba(255, 50, 70, 0.3)" : "rgba(56, 226, 124, 0.28)";
    ctx.fillRect(this.exit.x, this.exit.y, this.exit.w, this.exit.h);
    ctx.strokeStyle = this.isDream && this.dreamExitMoved ? "#ff4757" : "#38e27c";
    ctx.strokeRect(this.exit.x, this.exit.y, this.exit.w, this.exit.h);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", this.exit.x + this.exit.w / 2, this.exit.y + this.exit.h / 2 + 4);

    // Player dot
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.r, 0, Math.PI * 2);
    ctx.fillStyle = "#38e27c";
    ctx.shadowColor = "#38e27c";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Glitch horizontal tears
    if (glitching) {
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,0,30,0.35)" : "rgba(255,255,255,0.2)";
        ctx.fillRect(0, Math.random() * this.height, this.width, 3 + Math.random() * 10);
      }
    }

    // Status message overlay
    if (this.statusTimer > 0 && this.statusText) {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(60, this.height / 2 - 34, this.width - 120, 68);
      ctx.strokeStyle = this.isDream ? "#ff2e3d" : "#38e27c";
      ctx.strokeRect(60, this.height / 2 - 34, this.width - 120, 68);
      ctx.fillStyle = this.isDream ? "#ff4757" : "#e8fff0";
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.statusText, this.width / 2, this.height / 2 + 7);
    }
  }
}

