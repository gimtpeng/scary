import * as THREE from "three";
import { I18n } from "./i18n.js";
import { HorrorAudio } from "./audio.js";
import { ApartmentWorld } from "./world.js";
import { MazeMinigame } from "./minigame.js";
import { HorrorEntities, drawJumpscareFace, drawCuteGhostOnCtx } from "./entities.js";
import { GameState } from "./gameState.js";

class LucidCheckApp {
  constructor() {
    this.i18n = new I18n("en");
    this.audio = new HorrorAudio();
    this.state = new GameState();

    // Player state
    this.seated = true;
    this.monitorFocused = false;
    this.settingsOpen = false;
    this.gunModalOpen = false;
    this.lockedInput = false;

    this.playerPos = new THREE.Vector3(0, 1.32, -2.12);
    this.yaw = 0;
    this.pitch = -0.05;
    this.sensitivity = 1.0;
    this.stamina = 100;
    this.keys = {};
    this.mouseLookActive = false;
    this.mouseEdgeTurn = 0;
    this.lastMouse = { x: null, y: null };
    this.stepTimer = 0;
    this.headBobTime = 0;
    this.cameraShake = 0;
    this.subtitleTimer = 0;
    this.ghostCheckCooldown = 5;
    this.randomScareTimer = 16;
    this.currentHover = null;
    this.jumpscareActive = false;
    this.eventCooldown = 14;
    this.activeDesktopApp = "maze";
    this.camNoiseTimer = 0;
    this.cctvGhostImg = new Image();
    this.cctvGhostImg.src = "./assets/ghost_body.jpg";

    this._cacheDOM();
    this._initThree();
    this._initSystems();
    this._bindUI();
    this._bindInput();

    this.i18n.applyToDOM();
    drawJumpscareFace(this.dom.jumpscareCanvas);

    this.clock = new THREE.Clock();
    this._animate();
  }

  _cacheDOM() {
    this.dom = {
      container: document.getElementById("canvas-container"),
      vignette: document.getElementById("vignette"),
      bloodFlash: document.getElementById("blood-flash"),
      whiteFlash: document.getElementById("white-flash"),
      eyelidTop: document.getElementById("eyelid-top"),
      eyelidBottom: document.getElementById("eyelid-bottom"),
      jumpscareOverlay: document.getElementById("jumpscare-overlay"),
      jumpscareCanvas: document.getElementById("jumpscare-canvas"),

      titleScreen: document.getElementById("title-screen"),
      btnStart: document.getElementById("btn-start"),
      btnHowTo: document.getElementById("btn-how-to-play"),
      howtoPanel: document.getElementById("howto-panel"),

      introCinematic: document.getElementById("intro-cinematic"),
      cinematicCanvas: document.getElementById("cinematic-canvas"),
      cinematicSub: document.getElementById("cinematic-sub"),
      btnSkipCinematic: document.getElementById("btn-skip-cinematic"),

      transitionScreen: document.getElementById("transition-screen"),
      transitionDay: document.getElementById("transition-day"),
      transitionTime: document.getElementById("transition-time"),
      transitionSub: document.getElementById("transition-sub"),

      hud: document.getElementById("hud"),
      hudDay: document.getElementById("hud-day"),
      hudClock: document.getElementById("hud-clock"),
      hudDiff: document.getElementById("hud-diff"),
      hudPosture: document.getElementById("hud-posture"),
      diffDesc: document.getElementById("diff-desc"),
      btnSettings: document.getElementById("btn-settings"),
      objectiveBanner: document.getElementById("objective-banner"),
      objectiveText: document.getElementById("objective-text"),
      crosshair: document.getElementById("crosshair"),
      interactPrompt: document.getElementById("interact-prompt"),
      subtitleBox: document.getElementById("subtitle-box"),
      subtitleText: document.getElementById("subtitle-text"),
      chaseHud: document.getElementById("chase-hud"),
      btnChaseShoot: document.getElementById("btn-chase-shoot"),
      staminaContainer: document.getElementById("stamina-container"),
      staminaFill: document.getElementById("stamina-fill"),
      controlsHint: document.getElementById("controls-hint"),

      gunModal: document.getElementById("gun-decision-modal"),
      btnShootSelf: document.getElementById("btn-shoot-self"),
      btnLeaveGun: document.getElementById("btn-leave-gun"),
      btnCancelGun: document.getElementById("btn-cancel-gun"),

      monitorOverlay: document.getElementById("monitor-overlay"),
      minigameCanvas: document.getElementById("minigame-canvas"),
      popupLayer: document.getElementById("popup-layer"),
      minigameStageLabel: document.getElementById("minigame-stage-label"),
      btnExitMonitor: document.getElementById("btn-exit-monitor"),
      winMaze: document.getElementById("win-maze"),
      winNotes: document.getElementById("win-notes"),
      winCam: document.getElementById("win-cam"),
      winChat: document.getElementById("win-chat"),
      pcNotesContent: document.getElementById("pc-notes-content"),
      pcCamCanvas: document.getElementById("pc-cam-canvas"),
      pcCamStatus: document.getElementById("pc-cam-status"),
      pcChatLog: document.getElementById("pc-chat-log"),
      winTrayClock: document.getElementById("win-tray-clock"),
      btnWinStart: document.getElementById("btn-win-start"),

      settingsModal: document.getElementById("settings-modal"),
      volumeSlider: document.getElementById("volume-slider"),
      sensitivitySlider: document.getElementById("sensitivity-slider"),
      btnResume: document.getElementById("btn-resume"),
      btnQuitTitle: document.getElementById("btn-quit-title"),

      endingScreen: document.getElementById("ending-screen"),
      endingTag: document.getElementById("ending-tag"),
      endingTitle: document.getElementById("ending-title"),
      endingDesc: document.getElementById("ending-desc"),
      endingStats: document.getElementById("ending-stats"),
      btnRetry: document.getElementById("btn-retry"),
      btnEndingTitle: document.getElementById("btn-ending-title")
    };
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050508);
    this.scene.fog = new THREE.FogExp2(0x050508, 0.085);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 40);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.dom.container.appendChild(this.renderer.domElement);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.6;

    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initSystems() {
    this.minigame = new MazeMinigame(
      this.dom.minigameCanvas,
      this.dom.popupLayer,
      this.audio,
      this.i18n,
      {
        onStageClear: (stageCleared) => {
          this.state.stagesClearedThisLoop = stageCleared;
          this.dom.minigameStageLabel.textContent = this.i18n.t("minigame_stage", { n: this.minigame.stage });
          // Trigger first household event after stage 1, second event on later days after stage 2
          if (
            !this.state.currentEvent &&
            this.state.eventsCompletedThisLoop < this.state.eventsRequiredThisLoop &&
            stageCleared >= this.state.eventsCompletedThisLoop + 1
          ) {
            this._triggerHouseholdEvent();
          } else if (this.state.canSpawnGun() && !this.state.gunReady) {
            this._spawnRevolver();
          }
          this._refreshHUDText();
        },
        onPopupClosed: (corrupted) => {
          const chance = this.state.isDream
            ? corrupted
              ? Math.min(0.58, 0.36 + this.state.day * 0.04)
              : 0.15
            : 0.08;
          if (Math.random() < chance) {
            this._triggerJumpscare(0.52);
            this._showSubtitle(this.i18n.t("react_popup_scare"), 3.2);
          }
        }
      }
    );

    this.world = new ApartmentWorld(this.scene, this.dom.minigameCanvas);
    this.entities = new HorrorEntities(this.scene, this.camera);
  }

  _bindUI() {
    // Language buttons (title + settings)
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.i18n.setLang(btn.dataset.lang);
        this._refreshHUDText();
        this._refreshDesktopContent();
        this._refreshDifficultyUI();
      });
    });

    // Difficulty selector buttons
    document.querySelectorAll(".diff-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.setDifficulty(btn.dataset.diff);
        this._refreshDifficultyUI();
      });
    });

    this.dom.btnHowTo.addEventListener("click", () => {
      this.dom.howtoPanel.classList.toggle("hidden");
    });

    this.dom.btnStart.addEventListener("click", () => {
      if (this.startingTransition) return;
      this.startingTransition = true;
      this.audio.init();
      this.audio.playHeartbeat(0.9);
      this.dom.titleScreen.classList.add("starting-horror");

      setTimeout(() => {
        this.audio.playGlitch();
      }, 650);

      setTimeout(() => {
        this.dom.titleScreen.classList.remove("starting-horror");
        this.startingTransition = false;
        this._startNewRun();
      }, 1750);
    });

    this.dom.btnRetry.addEventListener("click", () => {
      this.audio.init();
      this._startNewRun(false);
    });

    this.dom.btnSkipCinematic.addEventListener("click", () => {
      this._finishIntroCinematic();
    });

    const backToTitle = () => {
      this._exitPointerLock();
      this.state.phase = "title";
      this.audio.setAmbientMode("silent");
      this.entities.stopChase();
      this.entities.resetHands();
      this._closeAllOverlays();
      this.dom.hud.classList.add("hidden");
      this.dom.endingScreen.classList.add("hidden");
      this.dom.titleScreen.classList.remove("hidden");
    };
    this.dom.btnQuitTitle.addEventListener("click", backToTitle);
    this.dom.btnEndingTitle.addEventListener("click", backToTitle);

    this.dom.btnSettings.addEventListener("click", () => this._toggleSettings(true));
    this.dom.btnResume.addEventListener("click", () => this._toggleSettings(false));

    this.dom.volumeSlider.addEventListener("input", (e) => {
      this.audio.setVolume(parseFloat(e.target.value));
    });
    this.dom.sensitivitySlider.addEventListener("input", (e) => {
      this.sensitivity = parseFloat(e.target.value);
    });

    this.dom.btnExitMonitor.addEventListener("click", () => this._setMonitorFocus(false));

    // Windows Desktop icons, taskbar tabs, and window close buttons
    document.querySelectorAll(".desktop-icon, .win-task-tab").forEach((el) => {
      el.addEventListener("click", () => {
        this._openDesktopApp(el.dataset.app);
      });
    });
    document.querySelectorAll("[data-close-app]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._closeDesktopApp(btn.dataset.closeApp);
      });
    });
    this.dom.btnWinStart.addEventListener("click", () => {
      // Quick toggle between desktop view and notes
      this._openDesktopApp(this.activeDesktopApp ? null : "notes");
    });

    // Gun modal actions
    this.dom.btnShootSelf.addEventListener("click", () => this._resolveGunChoice("shoot"));
    this.dom.btnLeaveGun.addEventListener("click", () => this._resolveGunChoice("leave"));
    this.dom.btnCancelGun.addEventListener("click", () => this._setGunModal(false));

    // Chase panic button (only fires once player sprints back into bedroom near desk)
    this.dom.btnChaseShoot.addEventListener("click", () => {
      if (this.state.phase === "chase") {
        this._tryChaseShoot();
      }
    });
  }

  _bindInput() {
    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;

      if (this.cinematicActive && (e.code === "Space" || e.code === "Escape")) {
        e.preventDefault();
        this._finishIntroCinematic();
        return;
      }

      if (this.state.phase !== "playing" && this.state.phase !== "chase") return;
      if (this.lockedInput) return;

      if (e.code === "Escape") {
        if (this.monitorFocused) {
          this._setMonitorFocus(false);
        } else if (this.gunModalOpen) {
          this._setGunModal(false);
        } else if (this.mouseLookActive && !document.pointerLockElement) {
          this._setMouseLook(false);
        } else {
          this._toggleSettings(!this.settingsOpen);
        }
        return;
      }

      if (e.code === "Tab" && this.monitorFocused) {
        e.preventDefault();
        this._setMonitorFocus(false);
        return;
      }

      if (this.settingsOpen || this.monitorFocused || this.gunModalOpen) return;

      if (e.code === "Space" && this.state.phase === "playing") {
        e.preventDefault();
        this._toggleSeated();
      } else if (e.code === "KeyE") {
        this._handleInteract();
      } else if (e.code === "KeyF") {
        if (this.state.phase === "chase") {
          this._tryChaseShoot();
        } else if (this.state.gunReady) {
          this._setGunModal(true);
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    // Click anywhere on screen (not on a button/modal) to lock mouse look
    const canvas = this.renderer.domElement;
    document.addEventListener("mousedown", (e) => {
      if (this.state.phase !== "playing" && this.state.phase !== "chase") return;
      if (this.monitorFocused || this.settingsOpen || this.gunModalOpen || this.lockedInput) return;
      if (e.target && e.target.closest && e.target.closest("button, input, .modal-overlay")) return;

      this.lastMouse = { x: e.clientX, y: e.clientY };
      this._setMouseLook(true);

      if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        try {
          const p = canvas.requestPointerLock();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (_) {
          // Seamless mouseLookActive fallback handles Streamlit iframe automatically
        }
      }
    });

    document.addEventListener("pointerlockchange", () => {
      if (document.pointerLockElement === canvas) {
        this._setMouseLook(true);
      } else if (this.state.phase === "playing" || this.state.phase === "chase") {
        // Keep mouseLookActive off when user explicitly presses ESC out of native pointer lock
        this._setMouseLook(false);
      }
    });

    window.addEventListener("blur", () => {
      this._setMouseLook(false);
    });

    window.addEventListener("mousemove", (e) => {
      if (this.state.phase !== "playing" && this.state.phase !== "chase") return;
      if (this.monitorFocused || this.settingsOpen || this.gunModalOpen || this.lockedInput) return;

      let dx = 0;
      let dy = 0;
      if (document.pointerLockElement === canvas) {
        dx = e.movementX;
        dy = e.movementY;
        this.mouseEdgeTurn = 0;
      } else if (this.mouseLookActive) {
        if (this.lastMouse.x !== null) {
          dx = e.clientX - this.lastMouse.x;
          dy = e.clientY - this.lastMouse.y;
        }
        this.lastMouse = { x: e.clientX, y: e.clientY };

        // Smooth edge-turning when cursor reaches left/right edge inside Streamlit iframe
        const edgeMargin = Math.max(80, window.innerWidth * 0.14);
        if (e.clientX < edgeMargin) {
          this.mouseEdgeTurn = (1 - e.clientX / edgeMargin) * 2.8;
        } else if (e.clientX > window.innerWidth - edgeMargin) {
          this.mouseEdgeTurn = -((e.clientX - (window.innerWidth - edgeMargin)) / edgeMargin) * 2.8;
        } else {
          this.mouseEdgeTurn = 0;
        }
      } else {
        return;
      }

      const scale = 0.0024 * this.sensitivity;
      this.yaw -= dx * scale;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - dy * scale));

      if (this.seated) {
        this.yaw = Math.max(-2.88, Math.min(2.88, this.yaw));
      }
    });
  }

  _setMouseLook(active) {
    this.mouseLookActive = active;
    if (!active) {
      this.mouseEdgeTurn = 0;
      this.lastMouse = { x: null, y: null };
    }
    document.body.classList.toggle("mouse-locked", active);
  }

  _exitPointerLock() {
    this._setMouseLook(false);
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  _closeAllOverlays() {
    this._setMonitorFocus(false);
    this._setGunModal(false);
    this._toggleSettings(false);
    this.dom.chaseHud.classList.add("hidden");
    this.dom.subtitleBox.classList.add("hidden");
    this.dom.vignette.classList.remove("danger", "morning");
  }

  _startNewRun(playIntro = true) {
    this.state.resetRun();
    this.dom.titleScreen.classList.add("hidden");
    this.dom.endingScreen.classList.add("hidden");
    this.dom.endingScreen.classList.remove("morning-ending");

    if (playIntro) {
      this._playIntroCinematic();
    } else {
      this._beginLoopTransition(
        this.i18n.t("trans_day", { day: this.state.day }),
        this.i18n.t("trans_start_sub")
      );
    }
  }

  _playIntroCinematic() {
    this.cinematicActive = true;
    this.cinematicMode = "intro";
    this.cinematicElapsed = 0;
    this.cinematicCue = 0;
    this.state.phase = "cinematic";
    this.audio.setAmbientMode("dark");
    this.dom.introCinematic.classList.remove("hidden");
    this.dom.hud.classList.add("hidden");
    this.dom.cinematicSub.textContent = this.i18n.t("intro_line_1");
  }

  _playEndingCinematic() {
    this.cinematicActive = true;
    this.cinematicMode = "ending";
    this.cinematicElapsed = 0;
    this.cinematicCue = 0;
    this.state.phase = "cinematic";
    this.audio.setAmbientMode("morning");
    this.dom.introCinematic.classList.remove("hidden");
    this.dom.hud.classList.add("hidden");
    this.dom.cinematicSub.textContent = this.i18n.t("outro_line_1");
  }

  _finishIntroCinematic() {
    if (!this.cinematicActive) return;
    const mode = this.cinematicMode;
    this.cinematicActive = false;
    this.dom.introCinematic.classList.add("hidden");
    this.dom.eyelidTop.classList.remove("closed");
    this.dom.eyelidBottom.classList.remove("closed");

    if (mode === "ending") {
      this._showEnding("clear");
    } else {
      this._beginLoopTransition(
        this.i18n.t("trans_day", { day: this.state.day }),
        this.i18n.t("trans_start_sub")
      );
    }
  }

  _updateEndingCinematic(dt) {
    this.cinematicElapsed += dt;
    const t = this.cinematicElapsed;

    if (t >= 2.7 && this.cinematicCue < 1) {
      this.cinematicCue = 1;
      this.dom.cinematicSub.textContent = this.i18n.t("outro_line_2");
    }
    if (t >= 5.5 && this.cinematicCue < 2) {
      this.cinematicCue = 2;
      this.dom.cinematicSub.textContent = this.i18n.t("outro_line_3");
    }
    if (t >= 8.2 && this.cinematicCue < 3) {
      this.cinematicCue = 3;
      this.dom.cinematicSub.textContent = this.i18n.t("outro_line_4");
    }
    if (t >= 10.6) {
      this._finishIntroCinematic();
      return;
    }

    const c = this.dom.cinematicCanvas;
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    const p = Math.min(1, t / 9.0); // 0 -> 1 sunrise progress

    // Helper linear color interpolation
    const lerp = (a, b, k) => Math.round(a + (b - a) * k);
    const skyTop = `rgb(${lerp(12, 92, p)}, ${lerp(18, 168, p)}, ${lerp(42, 232, p)})`;
    const skyMid = `rgb(${lerp(34, 245, p)}, ${lerp(28, 178, p)}, ${lerp(64, 118, p)})`;
    const skyBot = `rgb(${lerp(48, 255, p)}, ${lerp(32, 234, p)}, ${lerp(56, 178, p)})`;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.55, skyMid);
    skyGrad.addColorStop(1, skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Rising Golden Sun behind the city skyline
    const sunX = w * 0.52;
    const sunY = h * (0.78 - p * 0.44);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 260 + p * 120);
    sunGlow.addColorStop(0, "rgba(255, 252, 224, 0.98)");
    sunGlow.addColorStop(0.25, "rgba(255, 212, 130, 0.65)");
    sunGlow.addColorStop(0.65, "rgba(255, 168, 92, 0.18)");
    sunGlow.addColorStop(1, "rgba(255, 168, 92, 0)");
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 360, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff9dc";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();

    // Gliding morning birds silhouettes
    ctx.strokeStyle = `rgba(38, 32, 42, ${0.25 + p * 0.45})`;
    ctx.lineWidth = 2;
    for (let b = 0; b < 5; b++) {
      const bx = ((t * (28 + b * 7) + b * 170) % (w + 120)) - 60;
      const by = 110 + b * 24 + Math.sin(t * 4 + b) * 6;
      const wing = Math.sin(t * 7 + b * 1.5) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + wing);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by + wing);
      ctx.stroke();
    }

    // Apartment city skyline silhouette bathed in sunrise backlight
    const bldgColor = `rgb(${lerp(18, 48, p)}, ${lerp(20, 42, p)}, ${lerp(32, 52, p)})`;
    ctx.fillStyle = bldgColor;
    const towers = [
      [0, 310, 145, 230],
      [135, 265, 165, 275],
      [310, 320, 135, 220],
      [560, 285, 155, 255],
      [705, 240, 140, 300],
      [835, 295, 130, 245]
    ];
    towers.forEach(([x, y, bw, bh]) => {
      ctx.fillRect(x, y, bw, bh);
      // Warm sunlit rooftop rim
      ctx.fillStyle = `rgba(255, 220, 145, ${0.15 + p * 0.45})`;
      ctx.fillRect(x, y, bw, 4);
      ctx.fillStyle = bldgColor;
    });

    // Diagonal warm volumetric sunbeams pouring through bedroom window
    ctx.save();
    ctx.globalAlpha = 0.08 + p * 0.22;
    ctx.fillStyle = "#ffe6a3";
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(220 + r * 140, 0);
      ctx.lineTo(310 + r * 140, 0);
      ctx.lineTo(140 + r * 170, h);
      ctx.lineTo(20 + r * 170, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating golden morning dust motes
    ctx.fillStyle = `rgba(255, 245, 210, ${0.3 + p * 0.45})`;
    for (let d = 0; d < 28; d++) {
      const dx = ((d * 83 + t * 14) % w);
      const dy = ((d * 47 - t * 9 + h * 4) % h);
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5 + (d % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // Bedroom Window Frame & Swaying Curtains foreground silhouette
    ctx.fillStyle = "#161418";
    ctx.fillRect(0, 0, 56, h);
    ctx.fillRect(w - 56, 0, 56, h);
    ctx.fillRect(0, h - 72, w, 72);
    // Center mullion bar
    ctx.fillRect(w / 2 - 7, 0, 14, h - 72);
    ctx.fillRect(56, h * 0.56, w - 112, 10);

    // Gentle fade to warm white at the very end
    if (t > 9.4) {
      const fade = Math.min(1, (t - 9.4) / 1.1);
      ctx.fillStyle = `rgba(255, 244, 218, ${fade})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Keep morning bird chirps running during ending cinematic
    this.audio.update(dt, 0);
  }

  _updateIntroCinematic(dt) {
    if (!this.cinematicActive) return;
    this.cinematicElapsed += dt;
    const t = this.cinematicElapsed;

    // Audio & subtitle story cues
    if (t >= 2.6 && this.cinematicCue < 1) {
      this.cinematicCue = 1;
      this.dom.cinematicSub.textContent = this.i18n.t("intro_line_2");
      this.audio.playPillRattle();
    }
    if (t >= 4.2 && this.cinematicCue < 2) {
      this.cinematicCue = 2;
      this.audio.playSwallow();
    }
    if (t >= 5.3 && this.cinematicCue < 3) {
      this.cinematicCue = 3;
      this.dom.cinematicSub.textContent = this.i18n.t("intro_line_3");
      this.audio.playHeartbeat(0.75);
    }
    if (t >= 6.8 && this.cinematicCue < 4) {
      this.cinematicCue = 4;
      this.dom.eyelidTop.classList.add("closed");
      this.dom.eyelidBottom.classList.add("closed");
    }
    if (t >= 8.1) {
      this._finishIntroCinematic();
      return;
    }

    // Render cinematic frame onto #cinematic-canvas
    const c = this.dom.cinematicCanvas;
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;

    // Drowsy camera sway & blur buildup in phase 3
    const drowsy = Math.max(0, (t - 5.0) / 3.0);
    const swayX = Math.sin(t * 1.4) * (6 + drowsy * 22);
    const swayY = Math.cos(t * 1.1) * (4 + drowsy * 16);

    ctx.save();
    ctx.fillStyle = "#06080d";
    ctx.fillRect(0, 0, w, h);

    // Cold blue monitor ambient glow from top-left
    const roomGlow = ctx.createRadialGradient(w * 0.25, h * 0.22, 20, w * 0.45, h * 0.5, 580);
    roomGlow.addColorStop(0, "rgba(62, 118, 185, 0.36)");
    roomGlow.addColorStop(0.55, "rgba(18, 28, 44, 0.28)");
    roomGlow.addColorStop(1, "rgba(3, 4, 7, 0.96)");
    ctx.fillStyle = roomGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.translate(swayX, swayY);

    // Dark wooden desk surface
    const deskGrad = ctx.createLinearGradient(0, h * 0.56, 0, h);
    deskGrad.addColorStop(0, "#231913");
    deskGrad.addColorStop(1, "#120c09");
    ctx.fillStyle = deskGrad;
    ctx.fillRect(-40, h * 0.58, w + 80, h * 0.45);

    // Glass of water on right
    const gx = w * 0.68;
    const gy = h * 0.42;
    const drinkLift = t >= 4.0 && t < 5.3 ? Math.sin(((t - 4.0) / 1.3) * Math.PI) * 140 : 0;
    ctx.save();
    ctx.translate(gx, gy - drinkLift);
    ctx.fillStyle = "rgba(170, 210, 235, 0.16)";
    ctx.strokeStyle = "rgba(200, 230, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.fillRect(-38, 0, 76, 130);
    ctx.strokeRect(-38, 0, 76, 130);
    ctx.fillStyle = "rgba(110, 175, 220, 0.28)";
    ctx.fillRect(-36, 52, 72, 76);
    ctx.restore();

    // Amber prescription sleeping-pill bottle (tilts & shakes during shot 2)
    const bx = w * 0.38;
    const by = h * 0.44;
    const tilt = t >= 2.5 && t < 4.3 ? -0.78 + Math.sin(t * 24) * 0.08 : 0;
    const lift = t >= 2.5 && t < 4.3 ? -55 : 0;
    ctx.save();
    ctx.translate(bx, by + lift);
    ctx.rotate(tilt);

    // Bottle body
    const bGrad = ctx.createLinearGradient(-46, 0, 46, 0);
    bGrad.addColorStop(0, "#6e2908");
    bGrad.addColorStop(0.5, "#bd4b11");
    bGrad.addColorStop(1, "#4d1b04");
    ctx.fillStyle = bGrad;
    ctx.fillRect(-46, -20, 92, 148);

    // White cap (removed when pouring)
    if (t < 2.5 || t >= 4.4) {
      ctx.fillStyle = "#e2dfd8";
      ctx.fillRect(-50, -46, 100, 28);
    }

    // White prescription label
    ctx.fillStyle = "#ebe6d8";
    ctx.fillRect(-42, 6, 84, 86);
    ctx.fillStyle = "#b81422";
    ctx.fillRect(-42, 6, 84, 14);
    ctx.fillStyle = "#16161a";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SLEEPING", 0, 36);
    ctx.fillText("PILLS", 0, 50);
    ctx.font = "9px monospace";
    ctx.fillStyle = "#8a1620";
    ctx.fillText("WARNING:", 0, 68);
    ctx.fillText("DO NOT OVERDOSE", 0, 80);
    ctx.restore();

    // Falling white tablets during pour shot (2.7s - 4.1s)
    if (t >= 2.7 && t < 4.2) {
      const pProg = Math.min(1, (t - 2.7) / 0.7);
      const pills = [
        [w * 0.48, h * 0.42 + pProg * 125],
        [w * 0.51, h * 0.39 + pProg * 145],
        [w * 0.46, h * 0.45 + pProg * 115]
      ];
      pills.forEach(([px, py], i) => {
        ctx.fillStyle = "#f4f2ec";
        ctx.beginPath();
        ctx.ellipse(px, py, 12, 7, 0.4 + i, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#bbb";
        ctx.stroke();
      });
    }

    // Drowsy double-vision darkness & heavy vignette closing in
    if (drowsy > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.85, drowsy * 0.9)})`;
      ctx.fillRect(-50, -50, w + 100, h + 100);
    }

    ctx.restore();

    // Subtle film grain
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }

  _beginLoopTransition(titleText, subText) {
    this.state.phase = "transition";
    this.lockedInput = true;
    this._exitPointerLock();
    this._closeAllOverlays();
    this.entities.stopChase();
    this.entities.resetHands();
    this.entities.hideGhost();

    const isBaby = this.state.isBabyMode();
    this.world.applyLoopState(this.state.isDream, this.state.day, this.state.anomalies, isBaby);
    this.entities.setBabyMode(isBaby);
    this.scene.background = new THREE.Color(isBaby ? 0x3b3847 : 0x050508);
    this.scene.fog = new THREE.FogExp2(isBaby ? 0x3b3847 : 0x050508, isBaby ? 0.022 : 0.085);
    this.dom.vignette.classList.toggle("baby-bright", isBaby);
    this.minigame.configure(this.state.day, this.state.isDream);
    this.dom.minigameStageLabel.textContent = this.i18n.t("minigame_stage", { n: 1 });
    this._refreshDesktopContent();
    this._openDesktopApp("maze", false);

    // Seat player back at desk
    this.seated = true;
    this.playerPos.set(0, 1.32, -2.12);
    this.yaw = 0;
    this.pitch = -0.05;
    this.stamina = 100;
    this.eventCooldown = 22;

    this.dom.transitionDay.textContent = titleText;
    this.dom.transitionTime.textContent = `${this.world.getFormattedClock()} AM`;
    this.dom.transitionSub.textContent = subText;
    this.dom.transitionScreen.classList.remove("hidden");
    this.dom.hud.classList.add("hidden");

    setTimeout(() => {
      if (this.state.phase !== "transition") return;
      this.dom.transitionScreen.classList.add("hidden");
      this.dom.hud.classList.remove("hidden");
      this.state.phase = "playing";
      this.lockedInput = false;
      this.audio.setAmbientMode("dark");
      this._refreshHUDText();
      this._blinkOpen();
    }, 2400);
  }

  _blinkOpen() {
    this.dom.eyelidTop.classList.add("closed");
    this.dom.eyelidBottom.classList.add("closed");
    setTimeout(() => {
      this.dom.eyelidTop.classList.remove("closed");
      this.dom.eyelidBottom.classList.remove("closed");
    }, 120);
  }

  _refreshDifficultyUI() {
    const diff = this.state.difficulty;
    document.querySelectorAll(".diff-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === diff);
    });
    if (this.dom.diffDesc) {
      this.dom.diffDesc.textContent = this.i18n.t(`diff_desc_${diff}`);
    }
    if (this.dom.hudDiff) {
      this.dom.hudDiff.textContent = this.i18n.t(`diff_${diff}`);
    }
  }

  _refreshHUDText() {
    this.dom.hudDay.textContent = this.i18n.t("day_label", { day: this.state.day });
    if (this.dom.hudDiff) {
      this.dom.hudDiff.textContent = this.i18n.t(`diff_${this.state.difficulty}`);
    }
    this.dom.hudPosture.textContent = this.i18n.t(this.seated ? "posture_seated" : "posture_standing");
    this.dom.staminaContainer.classList.toggle("hidden", this.seated);

    if (this.state.phase === "chase") {
      this.dom.objectiveText.textContent = this.i18n.t("obj_chase");
      this.dom.objectiveBanner.classList.add("urgent");
      this.dom.controlsHint.textContent = this.i18n.t("controls_chase");
      return;
    }

    this.dom.objectiveBanner.classList.toggle("urgent", this.state.gunReady || Boolean(this.state.currentEvent));
    if (this.state.gunReady) {
      this.dom.objectiveText.textContent = this.i18n.t("obj_gun_ready");
    } else if (this.state.currentEvent === "locked_door") {
      this.dom.objectiveText.textContent = this.i18n.t("obj_event_door");
    } else if (this.state.currentEvent === "delivery") {
      this.dom.objectiveText.textContent = this.i18n.t("obj_event_delivery");
    } else if (this.state.currentEvent === "ramen") {
      this.dom.objectiveText.textContent = this.i18n.t("obj_event_ramen");
    } else if (this.state.stagesClearedThisLoop < this.state.requiredStages) {
      this.dom.objectiveText.textContent = this.i18n.t("obj_play_maze", {
        done: this.state.stagesClearedThisLoop,
        req: this.state.requiredStages
      });
    } else {
      this.dom.objectiveText.textContent = this.i18n.t("obj_inspect_clues", {
        done: this.state.cluesCheckedThisLoop.size,
        req: this.state.requiredClues
      });
    }

    this.dom.controlsHint.textContent = this.i18n.t(
      this.seated ? "controls_seated" : "controls_standing"
    );
  }

  _showSubtitle(text, duration = 4.0) {
    this.dom.subtitleText.textContent = text;
    this.dom.subtitleBox.classList.remove("hidden");
    this.subtitleTimer = duration;
  }

  _toggleSeated() {
    if (this.seated) {
      this.seated = false;
      this.playerPos.set(0.0, 1.62, -1.25);
      this.audio.playFootstep(false);
    } else {
      // Allow sitting if near desk/chair
      const distToChair = Math.hypot(this.playerPos.x - 0, this.playerPos.z - -2.08);
      if (distToChair < 2.2) {
        this.seated = true;
        this.playerPos.set(0, 1.32, -2.12);
        this.yaw = 0;
        this.pitch = -0.05;
      }
    }
    this._refreshHUDText();
  }

  _setMonitorFocus(focused) {
    this.monitorFocused = focused;
    this.minigame.setFocused(focused && this.activeDesktopApp === "maze");
    this.dom.monitorOverlay.classList.toggle("hidden", !focused);
    if (focused) {
      this._exitPointerLock();
      this._refreshDesktopContent();
    }
  }

  _openDesktopApp(app, countAsClue = true) {
    this.activeDesktopApp = app;
    const windows = {
      maze: this.dom.winMaze,
      notes: this.dom.winNotes,
      cam: this.dom.winCam,
      chat: this.dom.winChat
    };
    for (const [key, winEl] of Object.entries(windows)) {
      winEl.classList.toggle("hidden", key !== app);
    }
    document.querySelectorAll(".win-task-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.app === app);
    });

    this.minigame.setFocused(this.monitorFocused && app === "maze");

    if (countAsClue && app && app !== "maze") {
      this.audio.playPopup(false);
      this._refreshDesktopContent();
      const clueKey = `pc_${app}`;
      if (!this.state.cluesCheckedThisLoop.has(clueKey)) {
        this.state.cluesCheckedThisLoop.add(clueKey);
        this.state.stats.cluesChecked += 1;
        this._showSubtitle(this.i18n.t("pc_clue_checked", { app: app.toUpperCase() }), 2.8);
        if (this.state.canSpawnGun() && !this.state.gunReady) {
          setTimeout(() => this._spawnRevolver(), 1200);
        }
        this._refreshHUDText();
      }
      if (this.state.isDream && this.state.anomalies.pc === "corrupted") {
        this.audio.playGlitch();
        if (app === "cam" && Math.random() < 0.25) {
          setTimeout(() => {
            if (this.state.phase === "playing") {
              this._triggerJumpscare(0.48);
              this._showSubtitle(this.i18n.t("react_popup_scare"), 3.0);
            }
          }, 550);
        }
      }
    }
  }

  _closeDesktopApp(app) {
    if (this.activeDesktopApp === app) {
      this._openDesktopApp(null, false);
    }
  }

  _refreshDesktopContent() {
    const pcCorrupted = this.state.isDream && this.state.anomalies.pc === "corrupted";
    const notesEl = this.dom.pcNotesContent;
    if (notesEl) {
      notesEl.textContent = this.i18n.t(pcCorrupted ? "pc_notes_dream" : "pc_notes_normal", {
        day: this.state.day
      });
      notesEl.parentElement.classList.toggle("corrupted", pcCorrupted);
    }

    if (this.dom.pcCamStatus) {
      this.dom.pcCamStatus.textContent = this.i18n.t(pcCorrupted ? "pc_cam_dream" : "pc_cam_normal");
      this.dom.pcCamStatus.classList.toggle("alert", pcCorrupted);
    }

    if (this.dom.pcChatLog) {
      const msgs = this.i18n.t(pcCorrupted ? "pc_chat_dream" : "pc_chat_normal");
      if (Array.isArray(msgs)) {
        this.dom.pcChatLog.innerHTML = msgs
          .map(
            (m) => `
            <div class="chat-msg ${m.creepy ? "creepy" : ""}">
              <div class="chat-sender">${m.sender}</div>
              <div>${m.text}</div>
            </div>`
          )
          .join("");
      }
    }
  }

  _renderCCTVFeed() {
    if (!this.dom.pcCamCanvas || this.activeDesktopApp !== "cam") return;
    const ctx = this.dom.pcCamCanvas.getContext("2d");
    const w = this.dom.pcCamCanvas.width;
    const h = this.dom.pcCamCanvas.height;
    const pcCorrupted = this.state.isDream && this.state.anomalies.pc === "corrupted";

    // Dark grainy hallway perspective
    ctx.fillStyle = "#080c0a";
    ctx.fillRect(0, 0, w, h);

    // Perspective hallway walls & floor
    ctx.strokeStyle = "rgba(90, 140, 110, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(155, 82);
    ctx.lineTo(305, 82);
    ctx.lineTo(w, 0);
    ctx.moveTo(0, h);
    ctx.lineTo(155, 200);
    ctx.lineTo(305, 200);
    ctx.lineTo(w, h);
    ctx.stroke();

    // Far front door rectangle
    ctx.fillStyle = "#0e1511";
    ctx.fillRect(155, 82, 150, 118);
    ctx.strokeRect(155, 82, 150, 118);

    // Flickering ceiling light bar on CCTV
    if (Math.random() > 0.25) {
      ctx.fillStyle = pcCorrupted ? "rgba(255, 45, 55, 0.45)" : "rgba(180, 240, 200, 0.35)";
      ctx.fillRect(205, 28, 50, 8);
    }

    // Dream anomaly: cute ghost in Baby Mode, scary ghost otherwise
    if (pcCorrupted) {
      const jitterX = (Math.random() - 0.5) * 5;
      const cx = 230 + jitterX;
      if (this.state.isBabyMode()) {
        drawCuteGhostOnCtx(ctx, cx, 155, 0.52);
      } else if (this.cctvGhostImg && this.cctvGhostImg.complete && this.cctvGhostImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.92;
        ctx.drawImage(this.cctvGhostImg, cx - 58, 66, 116, 178);
        ctx.restore();
      }
      // Red REC motion-detection bounding box
      ctx.strokeStyle = this.state.isBabyMode() ? "#ff85b3" : "#ff2e3d";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 46, 68, 92, 172);
    }

    // CCTV static grain & timestamp
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = `rgba(180, 255, 210, ${Math.random() * 0.14})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 12 + Math.random() * 40, 1.5);
    }

    ctx.fillStyle = pcCorrupted ? "#ff3846" : "#5ee28a";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`● REC  CAM-01  ${this.world.getFormattedClock()}`, 12, 20);
  }

  _setGunModal(open) {
    this.gunModalOpen = open;
    this.dom.gunModal.classList.toggle("hidden", !open);
    if (open) {
      this._exitPointerLock();
      this.audio.playGunCock();
    }
  }

  _toggleSettings(open) {
    this.settingsOpen = open;
    this.dom.settingsModal.classList.toggle("hidden", !open);
    if (open) this._exitPointerLock();
  }

  _triggerHouseholdEvent() {
    if (this.state.currentEvent) return;
    const ev = this.state.pickRandomEvent();
    this.state.currentEvent = ev;

    if (this.monitorFocused) {
      this._setMonitorFocus(false);
    }

    if (ev === "locked_door") {
      this.world.setDoorState(false, true);
      this.audio.playDoorKnock();
      this.cameraShake = 0.25;
    } else if (ev === "delivery") {
      this.world.setDeliveryVisible(true);
      this.audio.playIntercom();
    } else if (ev === "ramen") {
      this.audio.playPopup(false);
    }

    this._refreshHUDText();
  }

  _spawnRevolver() {
    if (this.state.gunReady) return;
    this.state.gunReady = true;
    this.world.setGunVisible(true);
    this.audio.playGunCock();
    this._showSubtitle(this.i18n.t("react_gun_spawn"), 4.2);
    this._refreshHUDText();
  }

  _startCorridorChase(sourceEvent = "delivery") {
    if (this.state.phase === "chase") return;
    this.state.phase = "chase";
    this.world.setDoorState(true, false);
    this.world.setGunVisible(true);
    this.audio.setAmbientMode("chase");
    this.audio.playJumpscare(this.state.isBabyMode());
    this.cameraShake = 0.55;
    this.dom.vignette.classList.add("danger");
    this.dom.chaseHud.classList.remove("hidden");
    this._showSubtitle(this.i18n.t("react_chase_start"), 4.0);

    // Spawn chaser behind the player along the 30m hallway so they sprint back to the bedroom!
    const spawnPos =
      sourceEvent === "ramen"
        ? new THREE.Vector3(0, 0, 32.8)
        : new THREE.Vector3(2.8, 0, 30.0);
    this.entities.startChase(spawnPos, this.state.getChaseSpeed());
    this._updateChasePrompt();
    this._refreshHUDText();
  }

  _canShootInChase() {
    // Player must sprint back into their bedroom (z <= 2.9) to grab the revolver on the desk!
    return this.playerPos.z <= 2.9;
  }

  _updateChasePrompt() {
    const canShoot = this._canShootInChase();
    const labelSpan = this.dom.btnChaseShoot.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent = this.i18n.t(canShoot ? "chase_grab_shoot" : "chase_need_desk");
    }
    this.dom.btnChaseShoot.style.opacity = canShoot ? "1" : "0.55";
  }

  _tryChaseShoot() {
    if (this._canShootInChase()) {
      this._resolveGunChoice("shoot");
    } else {
      this._showSubtitle(this.i18n.t("chase_need_desk"), 1.6);
    }
  }

  _triggerJumpscare(duration = 0.65) {
    this.audio.playJumpscare(this.state.isBabyMode());
    this.cameraShake = this.state.isBabyMode() ? 0.15 : 0.6;
    this.jumpscareActive = true;
    this.dom.jumpscareOverlay.classList.remove("hidden");
    setTimeout(() => {
      this.jumpscareActive = false;
      this.dom.jumpscareOverlay.classList.add("hidden");
    }, duration * 1000);
  }

  _handleInteract() {
    if (!this.currentHover) return;
    const id = this.currentHover.userData.interactId;

    if (id === "monitor") {
      if (!this.seated) {
        this.seated = true;
        this.playerPos.set(0, 1.32, -2.12);
        this.yaw = 0;
        this.pitch = -0.05;
        this._refreshHUDText();
      }
      this._setMonitorFocus(true);
      return;
    }

    if (id === "chair") {
      this._toggleSeated();
      return;
    }

    if (id === "gun" && this.state.gunReady) {
      this._setGunModal(true);
      return;
    }

    if (id === "door") {
      if (this.world.doorLocked) {
        this.audio.playDoorKnock();
        this.cameraShake = 0.2;
        this._showSubtitle(this.i18n.t("event_door_locked_msg"), 4.5);
        this.world.setDoorState(false, false);
        if (this.state.currentEvent === "locked_door") {
          this.state.eventsCompletedThisLoop += 1;
          this.state.currentEvent = null;
          this.eventCooldown = 18;
          if (this.state.canSpawnGun()) {
            setTimeout(() => this._spawnRevolver(), 2200);
          }
          this._refreshHUDText();
        }
      } else {
        this.audio.playDoorCreak();
        this.world.setDoorState(!this.world.doorOpen, false);
      }
      return;
    }

    if (id === "delivery" && this.state.currentEvent === "delivery") {
      this.world.setDeliveryVisible(false);
      this.state.eventsCompletedThisLoop += 1;
      this.state.currentEvent = null;
      this.eventCooldown = 18;
      this._showSubtitle(this.i18n.t("event_delivery_done"), 3.5);
      // In a Dream, trigger terrifying corridor chase (only after enough tension or on final event)
      if (this.state.isDream && Math.random() < 0.72) {
        setTimeout(() => {
          if (this.state.phase === "playing") this._startCorridorChase("delivery");
        }, 1200);
      } else if (this.state.canSpawnGun()) {
        this._spawnRevolver();
      }
      this._refreshHUDText();
      return;
    }

    if (id === "ramen" && this.state.currentEvent === "ramen") {
      this.world.setStoveActive(true);
      this.audio.playBoiling();
      this.state.eventsCompletedThisLoop += 1;
      this.state.currentEvent = null;
      this.eventCooldown = 18;
      this._showSubtitle(this.i18n.t("event_ramen_done"), 3.5);
      if (this.state.isDream && Math.random() < 0.72) {
        setTimeout(() => {
          if (this.state.phase === "playing") this._startCorridorChase("ramen");
        }, 1400);
      } else if (this.state.canSpawnGun()) {
        this._spawnRevolver();
      }
      this._refreshHUDText();
      return;
    }

    // Clue Inspections
    this.state.stats.cluesChecked += 1;
    this.state.cluesCheckedThisLoop.add(id === "desk_clock" ? "wall_clock" : id);
    if (this.state.canSpawnGun() && !this.state.gunReady) {
      setTimeout(() => this._spawnRevolver(), 1200);
    }
    this._refreshHUDText();
    if (id === "wall_clock" || id === "desk_clock") {
      if (this.state.anomalies.clock === "backwards") {
        this._showSubtitle(this.i18n.t("inspect_clock_dream_backwards"));
      } else if (this.state.anomalies.clock === "frozen") {
        this._showSubtitle(this.i18n.t("inspect_clock_dream_frozen"));
      } else {
        this._showSubtitle(this.i18n.t("inspect_clock_normal", { time: this.world.getFormattedClock() }));
      }
    } else if (id === "window") {
      const w = this.state.anomalies.window;
      if (w === "red_moon") this._showSubtitle(this.i18n.t("inspect_window_dream_red"));
      else if (w === "void") this._showSubtitle(this.i18n.t("inspect_window_dream_void"));
      else if (w === "figure") {
        this._showSubtitle(this.i18n.t("inspect_window_dream_figure"));
        this.audio.playGlitch();
        if (Math.random() < 0.28) this._triggerJumpscare(0.48);
      } else this._showSubtitle(this.i18n.t("inspect_window_normal"));
    } else if (id === "mirror") {
      if (this.state.anomalies.mirror === "ghost") {
        this._showSubtitle(this.i18n.t("inspect_mirror_dream"));
        this.audio.playGlitch();
        this.cameraShake = 0.28;
        if (Math.random() < 0.32) this._triggerJumpscare(0.5);
      } else {
        this._showSubtitle(this.i18n.t("inspect_mirror_normal"));
      }
    } else if (id === "shelf") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.shelf === "upside_down" ? "inspect_shelf_dream" : "inspect_shelf_normal")
      );
    } else if (id === "painting") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.painting === "eyes" ? "inspect_painting_dream" : "inspect_painting_normal")
      );
    } else if (id === "wardrobe") {
      const opening = !this.world.wardrobeOpen;
      this.world.setWardrobeOpen(opening);
      this.audio.playDoorCreak();
      if (opening) {
        if (this.state.anomalies.wardrobe === "entity") {
          this._showSubtitle(this.i18n.t("inspect_wardrobe_dream"), 4.2);
          this.audio.playGlitch();
          this.cameraShake = 0.38;
          if (Math.random() < 0.4) {
            this._triggerJumpscare(0.52);
          }
        } else {
          this._showSubtitle(this.i18n.t("inspect_wardrobe_normal"));
        }
      }
    } else if (id === "tv") {
      if (this.state.anomalies.tv === "static_face") {
        this._showSubtitle(this.i18n.t("inspect_tv_dream"), 4.0);
        this.audio.playGlitch();
        if (Math.random() < 0.28) this._triggerJumpscare(0.48);
      } else {
        this._showSubtitle(this.i18n.t("inspect_tv_normal"));
      }
    } else if (id === "doll") {
      if (this.state.anomalies.doll === "staring") {
        this._showSubtitle(this.i18n.t("inspect_doll_dream"), 4.0);
        this.audio.playGlitch();
        this.cameraShake = 0.25;
      } else {
        this._showSubtitle(this.i18n.t("inspect_doll_normal"));
      }
    } else if (id === "poster") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.poster === "cursed" ? "inspect_poster_dream" : "inspect_poster_normal")
      );
    } else if (id === "fan") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.fan === "frenzy" ? "inspect_fan_dream" : "inspect_fan_normal")
      );
    } else if (id === "footprints") {
      this._showSubtitle(this.i18n.t("inspect_footprints_dream"), 4.0);
      this.audio.playGlitch();
    } else if (id === "bath_mirror") {
      if (this.state.anomalies.bath_mirror === "blood_writing") {
        this._showSubtitle(this.i18n.t("inspect_bath_mirror_dream"), 4.0);
        this.audio.playGlitch();
      } else {
        this._showSubtitle(this.i18n.t("inspect_bath_mirror_normal"));
      }
    } else if (id === "storage") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.storage === "floating_boxes" ? "inspect_storage_dream" : "inspect_storage_normal")
      );
    } else if (id === "spare_room") {
      if (this.state.anomalies.spare_room === "chair_watcher") {
        this._showSubtitle(this.i18n.t("inspect_spare_room_dream"), 4.0);
        this.audio.playGlitch();
      } else {
        this._showSubtitle(this.i18n.t("inspect_spare_room_normal"));
      }
    } else if (id === "washer") {
      this._showSubtitle(
        this.i18n.t(this.state.anomalies.washer === "blood_spin" ? "inspect_washer_dream" : "inspect_washer_normal")
      );
    }
  }

  _resolveGunChoice(choice) {
    if (this.lockedInput) return;
    this.lockedInput = true;
    this._setGunModal(false);
    this._exitPointerLock();
    this.entities.stopChase();
    this.dom.chaseHud.classList.add("hidden");
    this.dom.vignette.classList.remove("danger");

    if (choice === "shoot") {
      this.audio.playGunshot();
      this.cameraShake = 0.7;

      if (this.state.isDream) {
        // [DREAM ESCAPE SUCCESS]
        this.dom.whiteFlash.style.opacity = "1";
        setTimeout(() => {
          this.dom.whiteFlash.style.opacity = "0";
          this.audio.playWakeUpGasp();
          this.state.advanceAfterDreamEscape();
          this._beginLoopTransition(
            this.i18n.t("trans_dream_escape"),
            this.i18n.t("react_dream_wake")
          );
        }, 480);
      } else {
        // [DEATH ENDING 1: TRAGIC MISJUDGMENT]
        this.dom.bloodFlash.style.opacity = "1";
        this.audio.setAmbientMode("silent");
        setTimeout(() => {
          this.audio.playFlatline();
          this._showEnding("misjudge");
          this.dom.bloodFlash.style.opacity = "0";
        }, 900);
      }
    } else {
      // Player left the gun
      if (!this.state.isDream) {
        // Reality confirmed!
        if (this.state.day >= this.state.maxDays) {
          // [FINAL SURVIVAL ENDING: MORNING SUNLIGHT]
          this._triggerMorningEnding();
        } else {
          // [DAY SURVIVED -> NEXT DAY]
          const clearedDay = this.state.day;
          this.state.advanceToNextDay();
          this._beginLoopTransition(
            this.i18n.t("trans_day_survived", { day: clearedDay }),
            this.i18n.t("trans_day_survived_sub")
          );
        }
      } else {
        // [DEATH ENDING 2: HANDS FROM BEHIND]
        this.seated = true;
        this.playerPos.set(0, 1.32, -1.52);
        this.yaw = 0;
        this.pitch = -0.05;
        this.entities.startHandsAttack();
        this.audio.playGlitch();
        setTimeout(() => {
          this._triggerJumpscare(0.75);
          this.dom.bloodFlash.style.opacity = "0.85";
          setTimeout(() => {
            this.entities.resetHands();
            this.dom.bloodFlash.style.opacity = "0";
            this._showEnding("hands");
          }, 780);
        }, 1550);
      }
    }
  }

  _triggerMorningEnding() {
    this.world.setMorningMode();
    this.scene.background = new THREE.Color(0xffe7c2);
    this.scene.fog = new THREE.FogExp2(0xffe7c2, 0.025);
    this.dom.vignette.classList.add("morning");
    this._playEndingCinematic();
  }

  _showEnding(type) {
    this.state.phase = "ending";
    this.lockedInput = false;
    this._exitPointerLock();
    this._closeAllOverlays();
    this.dom.hud.classList.add("hidden");

    const isClear = type === "clear";
    this.dom.endingScreen.classList.toggle("morning-ending", isClear);
    if (!isClear) {
      this.audio.setAmbientMode("silent");
      this.scene.background = new THREE.Color(0x050508);
      this.scene.fog = new THREE.FogExp2(0x050508, 0.085);
    }

    this.dom.endingTag.textContent = this.i18n.t(`end_${type}_tag`);
    this.dom.endingTitle.textContent = this.i18n.t(`end_${type}_title`);
    this.dom.endingDesc.textContent = this.i18n.t(`end_${type}_desc`);

    this.dom.endingStats.innerHTML = `
      <div class="stat-item">${this.i18n.t("stat_days")}<strong>${this.state.stats.daysReached} / 5</strong></div>
      <div class="stat-item">${this.i18n.t("stat_dreams")}<strong>${this.state.stats.dreamsEscaped}</strong></div>
      <div class="stat-item">${this.i18n.t("stat_clues")}<strong>${this.state.stats.cluesChecked}</strong></div>
    `;

    this.dom.endingScreen.classList.remove("hidden");
  }

  _updateMovement(dt) {
    if (this.seated || this.monitorFocused || this.settingsOpen || this.gunModalOpen || this.lockedInput) {
      return;
    }

    let forward = 0;
    let right = 0;
    if (this.keys["KeyW"]) forward += 1;
    if (this.keys["KeyS"]) forward -= 1;
    if (this.keys["KeyD"]) right += 1;
    if (this.keys["KeyA"]) right -= 1;

    const moving = forward !== 0 || right !== 0;
    const wantsSprint = (this.keys["ShiftLeft"] || this.keys["ShiftRight"]) && moving && this.stamina > 5;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 16 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 20 * dt);
    }
    this.dom.staminaFill.style.width = `${this.stamina}%`;

    if (!moving) return;

    const speed = wantsSprint ? 4.4 : 2.5;
    const len = Math.hypot(forward, right);
    forward /= len;
    right /= len;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const dx = (-sinY * forward + cosY * right) * speed * dt;
    const dz = (-cosY * forward - sinY * right) * speed * dt;

    // Axis-separated sliding collision
    const nextX = this.playerPos.x + dx;
    if (this.world.isWalkable(nextX, this.playerPos.z)) {
      this.playerPos.x = nextX;
    }
    const nextZ = this.playerPos.z + dz;
    if (this.world.isWalkable(this.playerPos.x, nextZ)) {
      this.playerPos.z = nextZ;
    }

    // Head bob & footsteps
    this.headBobTime += dt * (wantsSprint ? 13 : 8);
    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      this.stepTimer = wantsSprint ? 0.3 : 0.48;
      this.audio.playFootstep(wantsSprint);
    }
  }

  _updateRaycast() {
    if (this.monitorFocused || this.settingsOpen || this.gunModalOpen || this.state.phase !== "playing") {
      this.currentHover = null;
      this.dom.crosshair.classList.remove("active");
      this.dom.interactPrompt.classList.add("hidden");
      return;
    }

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObjects(this.world.interactables, false);

    let valid = null;
    for (const h of hits) {
      const obj = h.object;
      const id = obj.userData.interactId;
      if (id === "gun" && !this.state.gunReady) continue;
      if (id === "delivery" && this.state.currentEvent !== "delivery") continue;
      if (id === "ramen" && this.state.currentEvent !== "ramen") continue;
      if (id === "chair" && this.seated) continue;
      if (id === "footprints" && this.state.anomalies.footprints !== "blood") continue;
      valid = obj;
      break;
    }

    this.currentHover = valid;
    if (valid) {
      this.dom.crosshair.classList.add("active");
      this.dom.interactPrompt.textContent = this.i18n.t(valid.userData.labelKey);
      this.dom.interactPrompt.classList.remove("hidden");
    } else {
      this.dom.crosshair.classList.remove("active");
      this.dom.interactPrompt.classList.add("hidden");
    }
  }

  _updateLoopProgression(dt) {
    if (this.state.phase !== "playing" || this.settingsOpen) return;

    this.state.loopElapsed += dt;

    // Trigger sudden household events over time if player hasn't triggered them via maze
    if (!this.state.currentEvent && this.state.eventsCompletedThisLoop < this.state.eventsRequiredThisLoop) {
      this.eventCooldown -= dt;
      if (this.eventCooldown <= 0) {
        this.eventCooldown = 28;
        this._triggerHouseholdEvent();
      }
    }

    // Fallback: ensure revolver eventually spawns after 95s so player is never softlocked
    if (!this.state.gunReady && !this.state.currentEvent && this.state.loopElapsed > 95) {
      this._spawnRevolver();
    }

    // Random dream ghost sighting & jumpscare when player turns head behind them
    if (this.state.isDream && !this.monitorFocused) {
      this.ghostCheckCooldown -= dt;
      if (this.ghostCheckCooldown <= 0 && Math.abs(this.yaw) > 1.9) {
        this.ghostCheckCooldown = 10;
        if (Math.random() < 0.55) {
          this.entities.spawnGhostSighting(new THREE.Vector3(0.15, 0, 2.25), this.playerPos, 1.8);
          this.audio.playGlitch();
          this._showSubtitle(this.i18n.t("event_ghost_sighting"), 2.8);
          if (Math.random() < 0.22) {
            setTimeout(() => {
              if (this.state.phase === "playing") this._triggerJumpscare(0.45);
            }, 350);
          }
        }
      }

      // Occasional surprise jumpscare while exploring the room or dark hallway
      this.randomScareTimer -= dt;
      if (this.randomScareTimer <= 0) {
        const inHallway = this.playerPos.z > 2.8;
        this.randomScareTimer = (inHallway ? 22 : 30) + Math.random() * 14;
        if (Math.random() < (inHallway ? 0.28 : 0.16)) {
          this._triggerJumpscare(0.48);
          this._showSubtitle(this.i18n.t("react_popup_scare"), 3.0);
        }
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());

    if (this.cinematicActive) {
      if (this.cinematicMode === "ending") {
        this._updateEndingCinematic(dt);
      } else {
        this._updateIntroCinematic(dt);
      }
      return;
    }

    if (this.jumpscareActive) {
      drawJumpscareFace(this.dom.jumpscareCanvas, this.state.isBabyMode());
    }

    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.dom.subtitleBox.classList.add("hidden");
      }
    }

    const inChase = this.state.phase === "chase";
    this.minigame.update(dt);

    // Update HUD live clock, Windows taskbar clock, live CCTV feed, and 3D monitor desktop texture
    const pcCorrupted = this.state.isDream && (this.state.anomalies.pc === "corrupted" || this.state.anomalies.clock !== "normal");
    const liveClockText = `${this.world.getFormattedClock(true)} AM`;
    const trayClockText = pcCorrupted && this.state.anomalies.pc === "corrupted"
      ? "??:??:??"
      : liveClockText;

    if (this.dom.hudClock) {
      this.dom.hudClock.textContent = liveClockText;
    }
    if (this.dom.winTrayClock) {
      this.dom.winTrayClock.textContent = trayClockText;
      this.dom.winTrayClock.classList.toggle("corrupted", pcCorrupted);
    }
    this._renderCCTVFeed();
    this.world.renderMonitorDesktop(
      this.activeDesktopApp,
      this.dom.minigameCanvas,
      this.dom.pcCamCanvas,
      trayClockText,
      pcCorrupted
    );

    // Audible fluorescent buzz when near/inside the hallway
    const nearHallway = this.playerPos.z > 2.0;
    this.world.update(dt, inChase, (vol) => {
      if (nearHallway && (this.state.phase === "playing" || inChase)) {
        this.audio.playFluorescentBuzz(vol);
      }
    }, this.playerPos);

    if (this.state.phase === "playing" || inChase) {
      // Keyboard arrow-key camera rotation (great fallback inside Streamlit iframe)
      if (!this.monitorFocused && !this.settingsOpen && !this.gunModalOpen && !this.lockedInput) {
        const keyLookSpeed = 2.1 * this.sensitivity * dt;
        if (this.keys["ArrowLeft"]) this.yaw += keyLookSpeed;
        if (this.keys["ArrowRight"]) this.yaw -= keyLookSpeed;
        if (this.keys["ArrowUp"]) this.pitch = Math.min(1.25, this.pitch + keyLookSpeed * 0.7);
        if (this.keys["ArrowDown"]) this.pitch = Math.max(-1.25, this.pitch - keyLookSpeed * 0.7);
      }

      // Apply smooth edge-turn rotation in Streamlit iframe fallback mode
      if (this.mouseLookActive && !document.pointerLockElement && this.mouseEdgeTurn !== 0) {
        this.yaw += this.mouseEdgeTurn * this.sensitivity * dt;
      }
      if (this.seated) {
        this.yaw = Math.max(-2.88, Math.min(2.88, this.yaw));
      }
      this._updateMovement(dt);
      this._updateRaycast();
      this._updateLoopProgression(dt);
      if (inChase) {
        this._updateChasePrompt();
      }
    }

    // Update entities & chaser catch check
    this.entities.update(dt, this.playerPos, () => {
      if (this.state.phase === "chase") {
        this.lockedInput = true;
        this._triggerJumpscare(0.8);
        this.dom.bloodFlash.style.opacity = "0.9";
        setTimeout(() => {
          this.dom.bloodFlash.style.opacity = "0";
          this._showEnding("chase");
        }, 820);
      }
    });

    // Camera transform with headbob & shake
    const bobY = this.seated ? 0 : Math.sin(this.headBobTime) * 0.035;
    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
      shakeX = (Math.random() - 0.5) * this.cameraShake * 0.14;
      shakeY = (Math.random() - 0.5) * this.cameraShake * 0.14;
    }

    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + bobY + shakeY,
      this.playerPos.z
    );
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Tension audio update
    const tension = inChase ? 1.0 : this.state.gunReady ? 0.55 : this.state.isDream ? 0.28 : 0.1;
    this.audio.update(dt, tension);

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new LucidCheckApp();
});

