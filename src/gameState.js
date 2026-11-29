export class GameState {
  constructor() {
    this.difficulty = "normal"; // 'easy' | 'normal' | 'hard'
    this.resetRun();
  }

  setDifficulty(diff) {
    if (["baby", "easy", "normal", "hard"].includes(diff)) {
      this.difficulty = diff;
    }
  }

  isBabyMode() {
    return this.difficulty === "baby";
  }

  resetRun() {
    this.day = 1;
    this.maxDays = 5;
    this.dreamsRemaining = this._rollDreamCount(1);
    this.isDream = this.dreamsRemaining > 0;
    this.anomalies = this._generateAnomalies(this.isDream, this.day);

    this.phase = "title"; // 'title' | 'transition' | 'playing' | 'chase' | 'ending'
    this.currentEvent = null; // null | 'locked_door' | 'delivery' | 'ramen'
    this.usedEventsThisLoop = [];
    this.eventsCompletedThisLoop = 0;
    this.cluesCheckedThisLoop = new Set();
    this.stagesClearedThisLoop = 0;

    this._applyDifficultyTargets();

    this.gunReady = false;
    this.loopElapsed = 0;

    // Stats
    this.stats = {
      daysReached: 1,
      dreamsEscaped: 0,
      cluesChecked: 0
    };
  }

  _applyDifficultyTargets() {
    if (this.difficulty === "baby" || this.difficulty === "easy") {
      this.eventsRequiredThisLoop = 1;
      this.requiredClues = 2;
      this.requiredStages = 1;
    } else if (this.difficulty === "hard") {
      this.eventsRequiredThisLoop = this.day >= 2 ? 2 : 1;
      this.requiredClues = this.day >= 2 ? 4 : 3;
      this.requiredStages = this.day >= 3 ? 3 : 2;
    } else {
      // normal
      this.eventsRequiredThisLoop = this.day >= 3 ? 2 : 1;
      this.requiredClues = this.day >= 3 ? 3 : 2;
      this.requiredStages = this.day >= 4 ? 3 : 2;
    }
  }

  _rollDreamCount(day) {
    const roll = Math.random();
    if (this.difficulty === "baby" || this.difficulty === "easy") {
      if (day <= 2) return roll < 0.15 ? 0 : 1;
      return roll < 0.12 ? 0 : roll < 0.7 ? 1 : 2;
    }
    if (this.difficulty === "hard") {
      if (day === 1) return roll < 0.08 ? 0 : roll < 0.4 ? 1 : 2;
      if (day <= 3) return roll < 0.08 ? 0 : roll < 0.45 ? 2 : 3;
      return roll < 0.06 ? 0 : 3;
    }
    // normal
    if (day === 1) return roll < 0.08 ? 0 : roll < 0.55 ? 1 : 2;
    if (day === 2) return roll < 0.08 ? 0 : roll < 0.35 ? 1 : 2;
    if (day === 3) return roll < 0.08 ? 0 : roll < 0.55 ? 2 : 3;
    if (day === 4) return roll < 0.08 ? 0 : roll < 0.45 ? 2 : 3;
    return roll < 0.05 ? 0 : roll < 0.4 ? 2 : 3;
  }

  _generateAnomalies(isDream, day) {
    const base = {
      clock: "normal",
      window: "normal",
      mirror: "normal",
      shelf: "normal",
      painting: "normal",
      pc: "normal",
      wardrobe: "normal",
      tv: "normal",
      doll: "normal",
      poster: "normal",
      fan: "normal",
      footprints: "normal",
      bath_mirror: "normal",
      storage: "normal",
      spare_room: "normal",
      washer: "normal"
    };
    if (!isDream) return base;

    const obviousPool = [
      { key: "clock", values: ["backwards", "frozen"] },
      { key: "window", values: ["red_moon", "void", "figure"] },
      { key: "mirror", values: ["ghost"] },
      { key: "tv", values: ["static_face"] },
      { key: "footprints", values: ["blood"] },
      { key: "washer", values: ["blood_spin"] }
    ];
    const hiddenPool = [
      { key: "wardrobe", values: ["entity"] },
      { key: "painting", values: ["eyes"] },
      { key: "shelf", values: ["upside_down"] },
      { key: "pc", values: ["corrupted"] },
      { key: "doll", values: ["staring"] },
      { key: "poster", values: ["cursed"] },
      { key: "fan", values: ["frenzy"] },
      { key: "bath_mirror", values: ["blood_writing"] },
      { key: "storage", values: ["floating_boxes"] },
      { key: "spare_room", values: ["chair_watcher"] }
    ];

    let count;
    let pool;
    if (this.difficulty === "baby" || this.difficulty === "easy") {
      // Easy / Baby: 5-6 clear anomalies spread everywhere
      count = 5 + (Math.random() < 0.5 ? 1 : 0);
      pool = [...obviousPool, ...hiddenPool].sort(() => Math.random() - 0.5);
    } else if (this.difficulty === "hard") {
      // Nightmare: Only 1-2 anomalies, heavily biased toward hidden/harder-to-check places
      count = day >= 3 ? (Math.random() < 0.65 ? 1 : 2) : (Math.random() < 0.4 ? 1 : 2);
      const shuffledHidden = hiddenPool.sort(() => Math.random() - 0.5);
      const shuffledObvious = obviousPool.sort(() => Math.random() - 0.5);
      pool = Math.random() < 0.78
        ? [...shuffledHidden, ...shuffledObvious]
        : [...shuffledObvious, ...shuffledHidden];
    } else {
      // Normal: 3-4 anomalies
      count = day <= 2 ? 4 : 3 + (Math.random() < 0.4 ? 1 : 0);
      pool = [...obviousPool, ...hiddenPool].sort(() => Math.random() - 0.5);
    }

    for (let i = 0; i < Math.min(count, pool.length); i++) {
      const item = pool[i];
      base[item.key] = item.values[Math.floor(Math.random() * item.values.length)];
    }
    return base;
  }

  pickRandomEvent() {
    const all = ["locked_door", "delivery", "ramen"];
    const unused = all.filter((e) => !this.usedEventsThisLoop.includes(e));
    const pool = unused.length > 0 ? unused : all;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.usedEventsThisLoop.push(picked);
    return picked;
  }

  canSpawnGun() {
    return (
      this.stagesClearedThisLoop >= this.requiredStages &&
      this.cluesCheckedThisLoop.size >= this.requiredClues &&
      this.eventsCompletedThisLoop >= this.eventsRequiredThisLoop &&
      !this.currentEvent
    );
  }

  advanceAfterDreamEscape() {
    this.stats.dreamsEscaped += 1;
    this.dreamsRemaining = Math.max(0, this.dreamsRemaining - 1);
    this.isDream = this.dreamsRemaining > 0;
    this._resetLoopFields();
  }

  advanceToNextDay() {
    this.day += 1;
    this.stats.daysReached = Math.max(this.stats.daysReached, this.day);
    this.dreamsRemaining = this._rollDreamCount(this.day);
    this.isDream = this.dreamsRemaining > 0;
    this._resetLoopFields();
  }

  _resetLoopFields() {
    this.anomalies = this._generateAnomalies(this.isDream, this.day);
    this.currentEvent = null;
    this.usedEventsThisLoop = [];
    this.eventsCompletedThisLoop = 0;
    this.cluesCheckedThisLoop = new Set();
    this.stagesClearedThisLoop = 0;
    this._applyDifficultyTargets();
    this.gunReady = false;
    this.loopElapsed = 0;
  }

  getChaseSpeed() {
    // Player sprint speed is 4.4 m/s, walk speed is 2.5 m/s
    if (this.difficulty === "baby") return Math.min(3.1, 2.3 + this.day * 0.12);
    if (this.difficulty === "easy") return Math.min(3.55, 2.65 + this.day * 0.16);
    if (this.difficulty === "hard") return Math.min(4.26, 3.45 + this.day * 0.17);
    return Math.min(4.08, 3.05 + this.day * 0.2);
  }
}
