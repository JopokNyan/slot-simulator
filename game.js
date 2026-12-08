// =========================================================
// 1. 오리지널 21칸 릴 배열표 & 유효 라인
// =========================================================
const REELS = [
  [
    "BELL", "7", "REP", "GRAPE", "REP", "GRAPE", "BAR",
    "CHERRY", "GRAPE", "REP", "GRAPE", "7", "JESTER", "GRAPE",
    "REP", "GRAPE", "CHERRY", "BAR", "GRAPE", "REP", "GRAPE"
  ],
  [
    "REP", "7", "GRAPE", "CHERRY", "REP", "BELL", "GRAPE",
    "CHERRY", "REP", "BAR", "GRAPE", "CHERRY", "REP", "BELL",
    "GRAPE", "CHERRY", "REP", "BAR", "GRAPE", "CHERRY", "JESTER"
  ],
  [
    "GRAPE", "7", "BAR", "BELL", "REP", "GRAPE", "JESTER",
    "BELL", "REP", "GRAPE", "JESTER", "BELL", "REP", "GRAPE",
    "JESTER", "BELL", "REP", "GRAPE", "JESTER", "BELL", "REP"
  ]
];

const PAYLINES_1 = [[1, 1, 1]];
const PAYLINES_2 = [[1, 1, 1], [0, 0, 0], [2, 2, 2]];
const PAYLINES_3 = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];

function getActiveLines(bet) {
  return PAYLINES_3;
}

const STEP_RAD = (Math.PI * 2) / 21;
const REEL_SPEED = 27.5;
const DELAY_BET_TO_LEVER = 0.24;
const DELAY_LEVER_TO_STOP = 0.36;
const WAIT_SECONDS = 1.0; //릴 회전 딜레이 속도

function buildSettingTable(bigTotal, regTotal, grapeW) {
  const jesterTotal = 164;
  const jesterBig   = 25;
  const jesterReg   = 16;
  const jesterMiss  = jesterTotal - jesterBig - jesterReg;

  const cherryTotal = 1860;
  const cherryBig   = 36;
  const cherryReg   = 40;
  const cherryMiss  = cherryTotal - cherryBig - cherryReg;

  const midCherryBig = 16;
  const soloBig      = Math.max(10, bigTotal - jesterBig - cherryBig - midCherryBig);
  const soloReg      = Math.max(10, regTotal - jesterReg - cherryReg);

  return [
    { flag: "MID_CHERRY_BIG", weight: midCherryBig },
    { flag: "JESTER_BIG",     weight: jesterBig },
    { flag: "JESTER_REG",     weight: jesterReg },
    { flag: "CHERRY_BIG",     weight: cherryBig },
    { flag: "CHERRY_REG",     weight: cherryReg },
    { flag: "SOLO_BIG",       weight: soloBig },
    { flag: "SOLO_REG",       weight: soloReg },
    { flag: "JESTER",         weight: jesterMiss },
    { flag: "CHERRY",         weight: cherryMiss },
    { flag: "BELL",           weight: 64 },
    { flag: "GRAPE",          weight: grapeW },
    { flag: "REPLAY",         weight: 8978 }
  ];
}

const SETTINGS = [
  { level: 1, bigRate: "1/268.6", regRate: "1/374.5", sumRate: "1/156.4", payoutPct: "97.0%",  table: buildSettingTable(244, 175, 10500) },
  { level: 2, bigRate: "1/267.5", regRate: "1/354.2", sumRate: "1/152.4", payoutPct: "98.0%",  table: buildSettingTable(245, 185, 10650) },
  { level: 3, bigRate: "1/260.1", regRate: "1/331.0", sumRate: "1/145.6", payoutPct: "99.8%",  table: buildSettingTable(252, 198, 10850) },
  { level: 4, bigRate: "1/249.2", regRate: "1/291.3", sumRate: "1/134.3", payoutPct: "102.7%", table: buildSettingTable(263, 225, 11050) },
  { level: 5, bigRate: "1/240.9", regRate: "1/257.0", sumRate: "1/124.4", payoutPct: "105.5%", table: buildSettingTable(272, 255, 11250) },
  { level: 6, bigRate: "1/237.4", regRate: "1/237.4", sumRate: "1/118.7", payoutPct: "107.3%", table: buildSettingTable(276, 276, 11500) }
];

const BIG_FLAGS = ["MID_CHERRY_BIG", "CHERRY_BIG", "JESTER_BIG", "SOLO_BIG"];
const REG_FLAGS = ["CHERRY_REG", "JESTER_REG", "SOLO_REG"];

const settingPool = [0, 1, 2, 3, 4, 4, 5, 5];
let savedSettingIdx = localStorage.getItem("slot_hidden_setting");

if (savedSettingIdx === null || !SETTINGS[Number(savedSettingIdx)]) {
  savedSettingIdx = String(settingPool[Math.floor(Math.random() * settingPool.length)]);
  localStorage.setItem("slot_hidden_setting", savedSettingIdx);
}
const hiddenSetting = SETTINGS[Number(savedSettingIdx)];

// =========================================================
// 2. 하이브리드 사운드 엔진 (sounds/*.mp3 자동 로드 + 합성음 자동 대체)
// =========================================================
const SOUND_FILES = {
  bill_in:     "sounds/bill_in.mp3",
  coin_drop:   "sounds/coin_drop.mp3",
  coin_insert: "sounds/coin_insert.mp3",
  bet:         "sounds/bet.mp3",
  lever:       "sounds/lever.mp3",
  reel_spin:   "sounds/reel_spin.mp3",
  stop:        "sounds/stop.mp3",
  gako:        "sounds/gako.mp3",
  tenpai:      "sounds/tenpai.mp3",
  payout:      "sounds/payout.mp3",
  replay:      "sounds/replay.mp3",
  fanfare_big: "sounds/fanfare_big.mp3",
  fanfare_reg: "sounds/fanfare_reg.mp3",
  bgm_big:     "sounds/bgm_big.mp3",
  bgm_reg:     "sounds/bgm_reg.mp3",
  ambience:    "sounds/ambience.mp3"
};

//
//사운드 볼륨 조절
//
const SOUND_VOLUMES = {
  bill_in:     0.75,
  coin_drop:   0.75,
  coin_insert: 0.75,
  bet:         0.55,
  lever:       0.80,
  reel_spin:   0.45,
  stop:        0.80,
  gako:        0.95,
  tenpai:      0.90,
  payout:      0.20,
  replay:      0.40,
  fanfare_big: 0.85,
  fanfare_reg: 0.85,
  bgm_big:     0.55,
  bgm_reg:     0.55,
  ambience:    0.18
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.buffers = {};
    this.loadingStarted = false;
    this.bgmTimer = null;
    this.bgmSource = null;
    this.bgmStep = 0;
    this.ambienceStarted = false;
    this.ambSource = null;
    this.reelSpinSource = null;
    this.reelSpinRequested = false;
    this.bgmStartTimer = null;
    this.fanfareSource = null;
    this.replaySource = null;
    this.masterVolume = 1.0;
    this.masterGain = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
      }
    }

    if (this.ctx && !this.loadingStarted) {
      this.loadingStarted = true;
      this.preloadAll();
    }
  }

  async preloadAll() {
    if (!this.ctx) return;
    const entries = Object.entries(SOUND_FILES);
    await Promise.all(entries.map(async ([key, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers[key] = decoded;
        if (key === "ambience" && this.ambienceStarted) {
          this.restartAmbienceWithBuffer();
        }
        if (key === "reel_spin" && this.reelSpinRequested && !this.reelSpinSource) {
          this.startReelSpin();
        }
      } catch (e) {
      }
    }));
  }

  unlock() {
    this.ensureContext();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().then(() => {
        if (this.reelSpinRequested && !this.reelSpinSource) {
          this.startReelSpin();
        }
      });
    } else if (this.reelSpinRequested && !this.reelSpinSource) {
      this.startReelSpin();
    }
    if (this.ctx && !this.ambienceStarted) this.startRoomAmbience();
    if (bonusMode && this.enabled && !this.bgmSource && !this.bgmTimer && !this.bgmStartTimer) {
      this.startBonusBGM(bonusMode);
    }
  }

  playBuffer(key, vol = 0.7, loop = false) {
    if (!this.enabled || !this.ctx || !this.buffers[key]) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[key];
    src.loop = loop;
    const gain = this.ctx.createGain();
    const finalVol = SOUND_VOLUMES[key] !== undefined ? SOUND_VOLUMES[key] : vol;
    gain.gain.value = finalVol;
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(0);
    return src;
  }

  restartAmbienceWithBuffer() {
    if (!this.ctx || !this.buffers.ambience) return;
    if (this.ambSource) {
      try { this.ambSource.stop(); } catch (e) {}
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.ambience;
    src.loop = true;
    src.connect(this.ambGain);
    src.start(0);
    this.ambSource = src;
  }

  startRoomAmbience() {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    this.ambGain = this.ctx.createGain();
    this.ambGain.gain.value = this.enabled ? SOUND_VOLUMES.ambience : 0;
    this.ambGain.connect(this.masterGain);

    if (this.buffers.ambience) {
      this.restartAmbienceWithBuffer();
      return;
    }

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.14;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;
    noise.connect(filter);
    filter.connect(this.ambGain);
    noise.start();
    this.ambSource = noise;
  }

  setVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (this.ambGain && this.ctx) {
      this.ambGain.gain.setValueAtTime(flag ? SOUND_VOLUMES.ambience : 0, this.ctx.currentTime);
    }

   if (!flag) {
      this.stopBonusBGM();
      this.stopReelSpin();
     if (this.fanfareSource) {
        try { this.fanfareSource.stop(); } catch (e) {}
        this.fanfareSource = null;
      }
      if (this.replaySource) {
        try { this.replaySource.stop(); } catch (e) {}
        this.replaySource = null;
      }
    }
  }

  tone(freq, dur, type, vol, delay, slideTo) {
    if (!this.enabled) return;
    this.unlock();

    if (!this.ctx) return;
    const t = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, t);

    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  playBillIn() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("bill_in", 0.75)) return;
    this.tone(240, 0.28, "sawtooth", 0.07, 0, 310);
    this.tone(480, 0.12, "sine", 0.08, 0.25, 720);
  }

  playCoinDrop(count) {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("coin_drop", 0.75)) return;
    const n = Math.min(count || 1, 16);
    for (let i = 0; i < n; i++) {
      const pitch = 2350 + Math.random() * 550;
      const d = i * 0.042;
      this.tone(pitch, 0.06, "sine", 0.075, d, pitch * 0.92);
      this.tone(pitch * 1.48, 0.04, "triangle", 0.04, d + 0.008);
    }
  }

  playCoinInsert() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("coin_insert", 0.75)) return;
    this.tone(2650, 0.055, "sine", 0.09, 0, 2200);
    this.tone(3820, 0.035, "triangle", 0.045, 0.01);
  }

  playBet(count = 1) {
    if (!this.enabled) return;
    this.unlock();
    const intervalMs = 40; // 배팅음 간격(ms)
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        if (!this.enabled) return;
        if (this.playBuffer("bet", 0.75)) return;
        this.tone(1120, 0.045, "triangle", 0.1, 0, 1480);
      }, i * intervalMs);
    }
  }

  playLever() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("lever", 0.8)) return;
    this.tone(130, 0.06, "square", 0.12, 0, 65);
    this.tone(360, 0.045, "triangle", 0.09, 0.02);
    this.tone(540, 0.065, "triangle", 0.09, 0.06);
  }

  playStop() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("stop", 0.8)) return;
    this.tone(185, 0.05, "square", 0.11, 0, 82);
    this.tone(680, 0.025, "triangle", 0.05, 0, 260);
  }

  playTenpai() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("tenpai", 0.9)) return;
    // tenpai.mp3 파일이 없을 때 기본 긴장감 합성음
    this.tone(740, 0.09, "triangle", 0.14, 0);
    this.tone(1108, 0.18, "sawtooth", 0.11, 0.07, 1174);
  }

  playImpactFlash() {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("gako", 0.95)) return;
    if (!this.ctx) return;
    this.tone(140, 0.24, "sawtooth", 0.26, 0, 38);
    this.tone(880, 0.15, "square", 0.2, 0, 195);
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.24));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.24;
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }

  playPayout(coins, isPremium) {
    if (!this.enabled) return;
    this.unlock();
    if (this.playBuffer("payout", 0.75)) return;
    if (isPremium) {
      [523, 659, 784, 1046, 1318, 1568].forEach((n, i) => {
        this.tone(n, 0.15, "triangle", 0.12, i * 0.055);
      });
      return;
    }
    const ticks = Math.min(coins, 12);
    for (let i = 0; i < ticks; i++) {
      this.tone(1020 + (i % 4) * 130, 0.045, "triangle", 0.07, i * 0.045);
    }
  }

  playReplay() {
    if (!this.enabled) return;
    this.unlock();
    if (this.replaySource) {
      try { this.replaySource.stop(); } catch (e) {}
      this.replaySource = null;
    }
    const src = this.playBuffer("replay", 0.8);
    if (src) {
      this.replaySource = src;
      return;
    }
    [523, 659, 784, 1046].forEach((n, i) => {
      this.tone(n, 0.06, "sine", 0.1, i * 0.045);
    });
  }

  playFanfare(type) {
    if (!this.enabled) return 0;
    this.unlock();
    const key = type === "BIG" ? "fanfare_big" : "fanfare_reg";
    if (this.buffers[key]) {
      if (this.fanfareSource) {
        try { this.fanfareSource.stop(); } catch (e) {}
      }
      this.fanfareSource = this.playBuffer(key, 0.85);
      return Math.ceil(this.buffers[key].duration * 1000) + 120;
    }
    if (type === "BIG") {
      [
        [523, 0.11, 0.00], [659, 0.11, 0.10], [784, 0.11, 0.20],
        [1046, 0.18, 0.30], [784, 0.10, 0.50], [1046, 0.45, 0.62]
      ].forEach(([f, d, t]) => {
        this.tone(f, d, "sawtooth", 0.12, t);
        this.tone(f / 2, d, "triangle", 0.09, t);
      });
      return 1100;
    } else {
      [
        [440, 0.11, 0.00], [554, 0.11, 0.11], [659, 0.12, 0.22], [880, 0.32, 0.35]
      ].forEach(([f, d, t]) => {
        this.tone(f, d, "triangle", 0.11, t);
      });
      return 750;
    }
  }

  startBonusBGM(type, delayMs = 0) {
    this.stopBonusBGM();
    if (!this.enabled) return;
    this.ensureContext();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    const key = type === "BIG" ? "bgm_big" : "bgm_reg";

    this.bgmStartTimer = setTimeout(() => {
      this.bgmStartTimer = null;
      if (!bonusMode || !this.enabled) return;
      if (this.buffers[key]) {
        this.bgmSource = this.playBuffer(key, 0.55, true);
        return;
      }

      const bigNotes = [
        587, 740, 880, 740, 987, 880, 740, 587,
        659, 784, 987, 784, 1174, 987, 880, 740,
        587, 880, 1174, 1108, 987, 880, 740, 880,
        987, 1108, 1174, 880, 1174, 0, 1174, 0
      ];
      const regNotes = [
        440, 523, 659, 523, 587, 659, 523, 440,
        392, 494, 587, 494, 523, 587, 659, 0
      ];
      const notes = type === "BIG" ? bigNotes : regNotes;
      const tempo = type === "BIG" ? 135 : 160;
      this.bgmStep = 0;
      this.bgmTimer = setInterval(() => {
        if (!this.enabled || !bonusMode) return;
        const n = notes[this.bgmStep % notes.length];
        if (n > 0) this.tone(n, tempo / 1150, "triangle", 0.06, 0);
        if (this.bgmStep % 2 === 0) {
          this.tone(type === "BIG" ? 147 : 110, tempo / 750, "sine", 0.08, 0);
        }
        this.bgmStep++;
      }, tempo);
    }, delayMs);
  }

  stopBonusBGM() {
    if (this.bgmStartTimer) {
      clearTimeout(this.bgmStartTimer);
      this.bgmStartTimer = null;
    }
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (e) {}
      this.bgmSource = null;
    }
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startReelSpin() {
    this.reelSpinRequested = true;
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || this.ctx.state !== "running" || !this.buffers.reel_spin) return;
    if (this.reelSpinSource) return; // 이미 재생 중이면 중복 방지
    this.reelSpinSource = this.playBuffer("reel_spin", 0.45, true);
  }

  stopReelSpin() {
    this.reelSpinRequested = false;
    if (this.reelSpinSource) {
      try { this.reelSpinSource.stop(); } catch (e) {}
      this.reelSpinSource = null;
    }
  }
} // ← class SoundEngine 끝

const sound = new SoundEngine();
sound.ensureContext();

// =========================================================
// 3. DOM 및 게임 상태 변수
// =========================================================
const container      = document.getElementById("scene-container");
const uiToggleBtn    = document.getElementById("ui-toggle-btn");
const hudLeft        = document.getElementById("hud-left");
const hoverLabel     = document.getElementById("hover-label");
const guideBar       = document.getElementById("guide-bar");
const hudCashEl      = document.getElementById("hud-cash");
const hudCardEl      = document.getElementById("hud-card");
const hudBankEl      = document.getElementById("hud-bank");

const camBtn         = document.getElementById("cam-btn");
const guideBtn       = document.getElementById("guide-btn");
const exchangeBtn    = document.getElementById("exchange-btn");
const soundBtn       = document.getElementById("sound-btn");
const noteModal      = document.getElementById("note-modal");
const noteContent    = document.getElementById("note-content");
const closeNoteBtn   = document.getElementById("close-note");
const exchangeModal  = document.getElementById("exchange-modal");
const exchangeBody   = document.getElementById("exchange-content");
const closeExBtn     = document.getElementById("close-exchange");
const manualBtn      = document.getElementById("manual-btn");
const manualModal    = document.getElementById("manual-modal");
const closeManualBtn = document.getElementById("close-manual");

let walletCash = 20000;
let totalSpentYen = 0;
let cardYen = 0;
let trayMedals = 0;
let credit = 0;
let bankedMedals = 0;

let bbCount = 0;
let rbCount = 0;
let currentGames = 0;
let totalGames = 0;
let lastPayout = 0;

let currentBet = 0;
let activeBet = 3;
let isReplayReady = false;
let guideEnabled = true;

let leverReadyAt = 0;
let stopReadyAt = 0;
let pendingWaitSpin = false;
let waitReleaseAt = 0;

let bonusMode = null;
let bonusGained = 0;
let bonusTarget = 0;

let reelPos = [3, 2, 0];
let reelOffset = [3, 2, 0];
let reelState = ["idle", "idle", "idle"];
let isDecided = [true, true, true];
let remainingDist = [0, 0, 0];
let bounceTimer = [0, 0, 0];
let spinEvaluated = true;

let holdingStop = [false, false, false];
let holdingCoinInsert = false;
let coinInsertTimer = 0;
let waitingReleaseForEval = false;

let currentFlag = "MISS";
let pendingBonus = null;
let isLampOn = false;
let isPremiumLamp = false;
let isSingleCherryPattern = false;
let willPlayImpact = false;

let leverAnim = 0;
let bet1Anim = 0;
let maxBetAnim = 0;
let payoutBtnAnim = 0;
let lampPulseTime = 0;
let bonusFlashTime = 0;
let leverRefreshPending = false;
let stopRefreshPending = false;

function isBusy() {
  return reelState.some(s => s !== "idle") || waitingReleaseForEval || pendingWaitSpin;
}

function getMaxBet() {
  return bonusMode ? 2 : 3;
}

// 배팅 후 레버가 활성화되는 시점을 예약 (START 램프 갱신용)
function armLever() {
  leverReadyAt = performance.now() / 1000 + DELAY_BET_TO_LEVER;
  leverRefreshPending = true;
}

if (typeof THREE === "undefined") {
  guideBar.textContent = "Three.js 3D 엔진을 불러오지 못했습니다. 인터넷 연결 후 F5를 눌러주세요.";
  throw new Error("Three.js not loaded");
}

// =========================================================
// 4. 3D 방(Room) & 조명
// =========================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080d);
scene.fog = new THREE.FogExp2(0x07080d, 0.018);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 120);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
container.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xcbd5e1, 0.9);
scene.add(ambientLight);

const ceilingSpot = new THREE.SpotLight(0xfff4e0, 1.85, 52, Math.PI / 2.5, 0.5);
ceilingSpot.position.set(1.5, 11.5, 10.5);
scene.add(ceilingSpot);

const deskWarmLight = new THREE.PointLight(0xffb86c, 1.1, 18);
deskWarmLight.position.set(-5.8, -1.2, 4.6);
scene.add(deskWarmLight);

const reelLight = new THREE.PointLight(0xffffff, 0.85, 16);
reelLight.position.set(0, 0.15, 6.0);
scene.add(reelLight);

const bonusHeaderLight = new THREE.PointLight(0xffaa00, 0, 10);
bonusHeaderLight.position.set(0, 3.8, 4.5);
scene.add(bonusHeaderLight);

const gogoLight = new THREE.PointLight(0x00a8ff, 0, 5.8);
gogoLight.position.set(-2.22, -1.62, 3.15);
scene.add(gogoLight);

const roomGroup = new THREE.Group();
scene.add(roomGroup);

const floorMat = new THREE.MeshStandardMaterial({ color: 0x151720, roughness: 0.82, metalness: 0.1 });
const wallMat  = new THREE.MeshStandardMaterial({ color: 0x10121a, roughness: 0.9,  metalness: 0.05 });
const woodMat  = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.65, metalness: 0.1 });
const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1d2029, roughness: 0.45, metalness: 0.7 });

const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.y = -6.2;
roomGroup.add(floorMesh);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), wallMat);
backWall.position.set(0, 8, -5.5);
roomGroup.add(backWall);

const deskMesh = new THREE.Mesh(new THREE.BoxGeometry(20, 0.45, 7.6), woodMat);
deskMesh.position.set(0, -5.45, 1.5);
roomGroup.add(deskMesh);

const deskLegL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 6.8), darkSteelMat);
deskLegL.position.set(-8.5, -5.9, 1.5);
roomGroup.add(deskLegL);

const deskLegR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 6.8), darkSteelMat);
deskLegR.position.set(8.5, -5.9, 1.5);
roomGroup.add(deskLegR);

const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.18, 20), darkSteelMat);
lampBase.position.set(-6.4, -5.14, 3.4);
roomGroup.add(lampBase);

const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 12), darkSteelMat);
lampPole.position.set(-6.4, -4.0, 3.4);
roomGroup.add(lampPole);

const lampShade = new THREE.Mesh(
  new THREE.ConeGeometry(0.75, 0.85, 20),
  new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: new THREE.Color(0xff9800), emissiveIntensity: 0.45, roughness: 0.4 })
);
lampShade.position.set(-6.2, -2.85, 3.55);
lampShade.rotation.z = -0.25;
roomGroup.add(lampShade);

// =========================================================
// 5. 7세그먼트 디지털 LED 렌더러
// =========================================================
const SEG_MAP = {
  "0": [1, 1, 1, 1, 1, 1, 0],
  "1": [0, 1, 1, 0, 0, 0, 0],
  "2": [1, 1, 0, 1, 1, 0, 1],
  "3": [1, 1, 1, 1, 0, 0, 1],
  "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1],
  "6": [1, 0, 1, 1, 1, 1, 1],
  "7": [1, 1, 1, 0, 0, 0, 0],
  "8": [1, 1, 1, 1, 1, 1, 1],
  "9": [1, 1, 1, 1, 0, 1, 1]
};

function drawHSeg(ctx, x, y, len, t) {
  const half = t / 2;
  ctx.beginPath();
  ctx.moveTo(x + half, y);
  ctx.lineTo(x + len - half, y);
  ctx.lineTo(x + len, y + half);
  ctx.lineTo(x + len - half, y + t);
  ctx.lineTo(x + half, y + t);
  ctx.lineTo(x, y + half);
  ctx.closePath();
  ctx.fill();
}

function drawVSeg(ctx, x, y, len, t) {
  const half = t / 2;
  ctx.beginPath();
  ctx.moveTo(x + half, y);
  ctx.lineTo(x + t, y + half);
  ctx.lineTo(x + t, y + len - half);
  ctx.lineTo(x + half, y + len);
  ctx.lineTo(x, y + len - half);
  ctx.lineTo(x, y + half);
  ctx.closePath();
  ctx.fill();
}

function draw7SegDigit(ctx, x, y, w, h, ch, litColor, dimColor) {
  const t = Math.max(3, Math.round(w * 0.21));
  const gap = 1.4;
  const halfH = h / 2;
  const active = SEG_MAP[ch] || [0, 0, 0, 0, 0, 0, 0];

  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.transform(1, 0, -0.08, 1, 0, 0);
  ctx.translate(-w / 2, -h / 2);

  const drawSeg = (idx, fn) => {
    if (active[idx]) {
      ctx.fillStyle = litColor;
      ctx.shadowColor = litColor;
      ctx.shadowBlur = 12;
      fn();
      ctx.shadowBlur = 0;
    } else if (dimColor) {
      ctx.fillStyle = dimColor;
      ctx.shadowBlur = 0;
      fn();
    }
  };

  drawSeg(0, () => drawHSeg(ctx, gap, 0, w - gap * 2, t));
  drawSeg(1, () => drawVSeg(ctx, w - t, gap, halfH - gap * 1.5, t));
  drawSeg(2, () => drawVSeg(ctx, w - t, halfH + gap * 0.5, halfH - gap * 1.5, t));
  drawSeg(3, () => drawHSeg(ctx, gap, h - t, w - gap * 2, t));
  drawSeg(4, () => drawVSeg(ctx, 0, halfH + gap * 0.5, halfH - gap * 1.5, t));
  drawSeg(5, () => drawVSeg(ctx, 0, gap, halfH - gap * 1.5, t));
  drawSeg(6, () => drawHSeg(ctx, gap, halfH - t / 2, w - gap * 2, t));

  ctx.restore();
}

function draw7SegNumber(ctx, rightX, topY, digitW, digitH, gap, valStr, slots, litColor, dimColor) {
  const padded = valStr === "" ? " ".repeat(slots) : valStr.padStart(slots, " ");
  const slice = padded.slice(-slots);
  for (let i = 0; i < slots; i++) {
    const ch = slice[i];
    const x = rightX - (slots - i) * digitW - (slots - 1 - i) * gap;
    draw7SegDigit(ctx, x, topY, digitW, digitH, ch, litColor, dimColor);
  }
}

// =========================================================
// 6. 도안 & 패널 텍스처 드로잉
// =========================================================
function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFourStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSymbolGraphic(ctx, sym) {
  if (sym === "7") {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(24, 44);
    ctx.lineTo(236, 44);
    ctx.lineTo(224, 86);
    ctx.quadraticCurveTo(170, 128, 152, 214);
    ctx.lineTo(42, 214);
    ctx.quadraticCurveTo(96, 134, 146, 92);
    ctx.lineTo(52, 92);
    ctx.lineTo(38, 114);
    ctx.lineTo(16, 114);
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#1a0004";
    ctx.stroke();
    const g = ctx.createLinearGradient(0, 44, 0, 214);
    g.addColorStop(0, "#ff4d57");
    g.addColorStop(0.35, "#df0014");
    g.addColorStop(0.7, "#9c000d");
    g.addColorStop(1, "#ff2938");
    ctx.fillStyle = g;
    ctx.fill();
    drawFourStar(ctx, 168, 146, 46, 9);
    ctx.fillStyle = "#fff176";
    ctx.fill();
    ctx.restore();
  } else if (sym === "BAR") {
    ctx.save();
    drawRoundRect(ctx, 16, 66, 224, 124, 24);
    const bg = ctx.createLinearGradient(0, 66, 0, 190);
    bg.addColorStop(0, "#2f3240");
    bg.addColorStop(0.5, "#0d0e14");
    bg.addColorStop(1, "#232633");
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#eab308";
    ctx.stroke();
    ctx.font = "900 72px Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fde047";
    ctx.fillText("BAR", 128, 131);
    ctx.restore();
  } else if (sym === "GRAPE") {
    ctx.save();
    ctx.fillStyle = "#167a36";
    ctx.strokeStyle = "#0a3b18";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(180, 126, 38, 66, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const berries = [
      [136, 70], [164, 82],
      [108, 94], [138, 104], [168, 118],
      [82, 122], [112, 134], [142, 148],
      [60, 152], [90, 166], [120, 178],
      [74, 194], [102, 202]
    ];
    berries.forEach(function (b) {
      const gr = ctx.createRadialGradient(b[0] - 6, b[1] - 6, 3, b[0], b[1], 22);
      gr.addColorStop(0, "#d4ff6b");
      gr.addColorStop(0.55, "#60cc29");
      gr.addColorStop(1, "#1e7a14");
      ctx.fillStyle = gr;
      ctx.strokeStyle = "#134a0d";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(b[0], b[1], 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

  } else if (sym === "REP") {
    ctx.save();
    // 고양이 귀 (좌/우)
    ctx.fillStyle = "#2563eb";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(54, 118); ctx.lineTo(44, 34); ctx.lineTo(108, 72); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(202, 118); ctx.lineTo(212, 34); ctx.lineTo(148, 72); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 귀 안쪽 (분홍)
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.moveTo(64, 102); ctx.lineTo(58, 54); ctx.lineTo(96, 78); ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(192, 102); ctx.lineTo(198, 54); ctx.lineTo(160, 78); ctx.closePath();
    ctx.fill();

    // 고양이 얼굴
    const g = ctx.createRadialGradient(110, 112, 14, 128, 138, 92);
    g.addColorStop(0, "#60a5fa");
    g.addColorStop(0.6, "#2563eb");
    g.addColorStop(1, "#1e3a8a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(128, 142, 86, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 하얀 입가 (볼)
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(110, 168, 22, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(146, 168, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 눈
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(92, 132, 13, 0, Math.PI * 2);
    ctx.arc(164, 132, 13, 0, Math.PI * 2);
    ctx.fill();

    // 눈 하이라이트
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(88, 127, 4.5, 0, Math.PI * 2);
    ctx.arc(160, 127, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 분홍 코
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(118, 152); ctx.lineTo(138, 152); ctx.lineTo(128, 164); ctx.closePath();
    ctx.fill();

    // 수염
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(32, 148); ctx.lineTo(68, 154);
    ctx.moveTo(30, 168); ctx.lineTo(68, 166);
    ctx.moveTo(224, 148); ctx.lineTo(188, 154);
    ctx.moveTo(226, 168); ctx.lineTo(188, 166);
    ctx.stroke();
    ctx.restore();
  } else if (sym === "CHERRY") {
    ctx.save();
    ctx.strokeStyle = "#11661b";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(82, 152);
    ctx.quadraticCurveTo(98, 68, 148, 44);
    ctx.quadraticCurveTo(164, 88, 166, 162);
    ctx.stroke();
    [[84, 168], [156, 178]].forEach(function (c) {
      const gr = ctx.createRadialGradient(c[0] - 14, c[1] - 14, 6, c[0], c[1], 48);
      gr.addColorStop(0, "#ff7888");
      gr.addColorStop(0.45, "#de0019");
      gr.addColorStop(1, "#6b000b");
      ctx.fillStyle = gr;
      ctx.strokeStyle = "#330006";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(c[0], c[1], 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

  } else if (sym === "BELL") {
    ctx.save();
    ctx.fillStyle = "#c98b00";
    ctx.beginPath();
    ctx.arc(128, 200, 22, 0, Math.PI * 2);
    ctx.fill();
    const gr = ctx.createLinearGradient(50, 48, 206, 186);
    gr.addColorStop(0, "#fff899");
    gr.addColorStop(0.5, "#ffd014");
    gr.addColorStop(1, "#c47e00");
    ctx.fillStyle = gr;
    ctx.strokeStyle = "#3b2300";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 42);
    ctx.bezierCurveTo(72, 46, 68, 126, 40, 182);
    ctx.lineTo(216, 182);
    ctx.bezierCurveTo(188, 126, 184, 46, 128, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

  } else if (sym === "JESTER") {
    ctx.save();
    ctx.strokeStyle = "#181822";
    ctx.lineWidth = 6;
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath();
    ctx.moveTo(64, 114); ctx.quadraticCurveTo(42, 46, 86, 54); ctx.lineTo(106, 98); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(104, 96); ctx.lineTo(128, 34); ctx.lineTo(152, 96); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.moveTo(150, 98); ctx.lineTo(170, 54); ctx.quadraticCurveTo(214, 46, 192, 114); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(128, 152, 52, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(108, 142, 6, 0, Math.PI * 2);
    ctx.arc(148, 142, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.arc(128, 158, 12, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#be123c";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(128, 165, 25, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}

function createSymbolMaterial(sym) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 256, 0);
  bg.addColorStop(0, "#d2d2d8");
  bg.addColorStop(0.08, "#f0f0f4");
  bg.addColorStop(0.92, "#f0f0f4");
  bg.addColorStop(1, "#d2d2d8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
  ctx.fillRect(0, 0, 256, 3);
  ctx.fillRect(0, 253, 256, 3);
  drawSymbolGraphic(ctx, sym);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: texture,
    emissiveIntensity: 0.16,
    roughness: 0.56,
    metalness: 0.0
  });
}

function createHeaderArtTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 210;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, 210);
  bg.addColorStop(0, "#1c1326");
  bg.addColorStop(1, "#09090d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 210);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 32px Georgia, serif";
  ctx.fillStyle = "#fde047";
  ctx.fillText("SLOT SIMULATOR", 384, 34);
  [185, 320, 455].forEach(function (x) {
    ctx.save();
    ctx.translate(x, 44);
    ctx.scale(0.55, 0.62);
    drawSymbolGraphic(ctx, "7");
    ctx.restore();
  });
  return new THREE.CanvasTexture(canvas);
}

function createVisorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0e1017";
  ctx.fillRect(0, 0, 640, 140);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 624, 124);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 72px Georgia, serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("BLACK JESTER", 320, 74);
  return new THREE.CanvasTexture(canvas);
}

function createLowerArtTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 290;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, 290);
  bg.addColorStop(0, "#12131c");
  bg.addColorStop(1, "#08090d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 290);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "italic 900 66px Georgia, serif";
  ctx.fillStyle = "#facc15";
  ctx.fillText("Black", 400, 64);
  ctx.font = "900 108px Georgia, serif";
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#2563eb";
  ctx.strokeText("JESTER", 384, 164);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("JESTER", 384, 164);
  ctx.font = "bold 17px sans-serif";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("AUTHENTIC PACHISLOT ROOM SIMULATOR", 384, 250);
  return new THREE.CanvasTexture(canvas);
}

function createPaytableTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");

  // 배경 & 테두리
  const bg = ctx.createLinearGradient(0, 0, 0, 140);
  bg.addColorStop(0, "#11131c");
  bg.addColorStop(1, "#07080c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 140);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 764, 136);

  function miniSym(sym, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 256, size / 256);
    drawSymbolGraphic(ctx, sym);
    ctx.restore();
  }

  function miniSymRect(sym, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 256, h / 256);
    drawSymbolGraphic(ctx, sym);
    ctx.restore();
  }

  ctx.textBaseline = "middle";

  // =====================================
  // 상단: GOGO CHANCE (7 7 7/BAR) + REPLAY
  // =====================================
  ctx.textAlign = "center";
  ctx.font = "900 23px Arial Black, sans-serif";
  ctx.fillStyle = "#facc15";
  ctx.fillText("BONUS GAME", 112, 26);

  ctx.font = "900 15px Consolas, monospace";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText("B.B +240 / R.B +96", 112, 50);

  // 7  7  [7 / BAR]
  miniSym("7", 216, 11, 54);
  miniSym("7", 272, 11, 54);
  miniSymRect("7", 330, 8, 56, 30);
  miniSymRect("BAR", 330, 36, 56, 30);

  // 상단 중앙 구분선
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(408, 14);
  ctx.lineTo(408, 60);
  ctx.stroke();

  // REPLAY + 고양이 3마리
  ctx.textAlign = "left";
  ctx.font = "900 22px Arial Black, sans-serif";
  ctx.fillStyle = "#60a5fa";
  ctx.fillText("REPLAY", 426, 38);
  miniSym("REP", 548, 11, 54);
  miniSym("REP", 608, 11, 54);
  miniSym("REP", 668, 11, 54);

  // 상/하단 가로 구분선
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 70);
  ctx.lineTo(754, 70);
  ctx.stroke();

// =====================================
  // 하단: 14 벨 / 10 제스터 / 8 포도 / 2~4 체리 - -
  // =====================================
  ctx.textAlign = "left";
  ctx.font = "900 24px monospace";

  // 14 BELL
  ctx.fillStyle = "#fde047";
  ctx.fillText("14", 14, 105);
  miniSym("BELL", 48, 81, 48);
  miniSym("BELL", 96, 81, 48);
  miniSym("BELL", 144, 81, 48);

  // 10 JESTER
  ctx.fillStyle = "#fde047";
  ctx.fillText("10", 204, 105);
  miniSym("JESTER", 238, 81, 48);
  miniSym("JESTER", 286, 81, 48);
  miniSym("JESTER", 334, 81, 48);

  // 8 GRAPE
  ctx.fillStyle = "#86efac";
  ctx.fillText("8", 396, 105);
  miniSym("GRAPE", 416, 81, 48);
  miniSym("GRAPE", 464, 81, 48);
  miniSym("GRAPE", 512, 81, 48);

  // 2~4 CHERRY - -
  ctx.font = "900 21px monospace";
  ctx.fillStyle = "#f1f5f9";
  ctx.fillText("2~4", 574, 105);
  miniSym("CHERRY", 618, 81, 48);

  // 체리 뒤 " - - " (와일드카드 표시)
  ctx.fillStyle = "#e2e8f0";
  drawRoundRect(ctx, 674, 101, 28, 8, 3);
  ctx.fill();
  drawRoundRect(ctx, 712, 101, 28, 8, 3);
  ctx.fill();

  return new THREE.CanvasTexture(canvas);
}

const leftPanelCanvas = document.createElement("canvas");
leftPanelCanvas.width = 160;
leftPanelCanvas.height = 420;
const leftPanelCtx = leftPanelCanvas.getContext("2d");
const leftPanelTex = new THREE.CanvasTexture(leftPanelCanvas);

let _lastBetLevel = null;
function drawLeftBetPanel(betLevel) {
  if (_lastBetLevel === betLevel) return;
  _lastBetLevel = betLevel;
  const ctx = leftPanelCtx;
  ctx.fillStyle = "#08080b";
  ctx.fillRect(0, 0, 160, 420);
  const nums = [
    { label: "3", y: 78,  lit: betLevel >= 3, glow: "#ff3b3b", fill: "#ff5c5c" },
    { label: "2", y: 204, lit: betLevel >= 2, glow: "#ff8822", fill: "#ffaa44" },
    { label: "1", y: 330, lit: betLevel >= 1, glow: "#ffe033", fill: "#fff066" }
  ];
  nums.forEach(function (n) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 112px Georgia, serif";
    if (n.lit) {
      ctx.shadowColor = n.glow;
      ctx.shadowBlur = 24;
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#ffffff";
      ctx.strokeText(n.label, 84, n.y);
      ctx.fillStyle = n.fill;
      ctx.fillText(n.label, 84, n.y);
    } else {
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#5a4636";
      ctx.strokeText(n.label, 84, n.y);
      ctx.fillStyle = "#2b1b16";
      ctx.fillText(n.label, 84, n.y);
    }
    ctx.restore();
  });
  leftPanelTex.needsUpdate = true;
}

const rightPanelCanvas = document.createElement("canvas");
rightPanelCanvas.width = 176;
rightPanelCanvas.height = 600;
const rightPanelCtx = rightPanelCanvas.getContext("2d");
const rightPanelTex = new THREE.CanvasTexture(rightPanelCanvas);

let _lastRightKey = "";
function drawRightStatusPanel(state) {
  const key = `${state.startLit}|${state.replayLit}|${state.waitLit}|${state.insertLit}`;
  if (_lastRightKey === key) return;
  _lastRightKey = key;
  const ctx = rightPanelCtx;
  ctx.fillStyle = "#08080b";
  ctx.fillRect(0, 0, 176, 600);
  const plates = [
    { text: "START",  sub: "",       y: 42,  lit: state.startLit,  bg: "#5c1414", fg: "#ff6b6b" },
    { text: "REPLAY", sub: "",       y: 146, lit: state.replayLit, bg: "#0e3c6b", fg: "#66d9ff" },
    { text: "WAIT",   sub: "",       y: 250, lit: state.waitLit,   bg: "#125224", fg: "#4ade80" },
    { text: "INSERT", sub: "MEDALS", y: 354, lit: state.insertLit, bg: "#66360c", fg: "#ffae42" }
  ];
  plates.forEach(function (p, idx) {
    ctx.save();
    drawRoundRect(ctx, 18, p.y, 140, 58, 8);
    ctx.fillStyle = p.lit ? p.bg : "#18181f";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = p.lit ? p.fg : "#4a3e35";
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = p.lit ? "#ffffff" : "#6e5c4e";
    if (p.lit) {
      ctx.shadowColor = p.fg;
      ctx.shadowBlur = 16;
    }
    if (p.sub) {
      ctx.font = "900 22px Arial Black, sans-serif";
      ctx.fillText(p.text, 88, p.y + 20);
      ctx.font = "900 18px Arial Black, sans-serif";
      ctx.fillText(p.sub, 88, p.y + 42);
    } else {
      ctx.font = "900 24px Arial Black, sans-serif";
      ctx.fillText(p.text, 88, p.y + 30);
    }
    ctx.restore();
    if (idx < 3) {
      ctx.fillStyle = "#524a44";
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★ ★ ★", 88, p.y + 84);
    }
  });
  ctx.save();
  ctx.translate(88, 514);
  ctx.scale(0.42, 0.42);
  ctx.translate(-128, -128);
  drawSymbolGraphic(ctx, "JESTER");
  ctx.restore();
  rightPanelTex.needsUpdate = true;
}

// 하단 중앙 CREDIT / COUNT / PAYOUT (가로폭 30, 세로 46)
const meterCanvas = document.createElement("canvas");
meterCanvas.width = 640;
meterCanvas.height = 176;
const meterCtx = meterCanvas.getContext("2d");
const meterTex = new THREE.CanvasTexture(meterCanvas);

let _lastMeterKey = "";
function drawMeterPanel(creditVal, countVal, payoutVal) {
  const key = `${creditVal}|${countVal}|${payoutVal}`;
  if (_lastMeterKey === key) return;
  _lastMeterKey = key;
  const ctx = meterCtx;
  ctx.fillStyle = "#08080b";
  ctx.fillRect(0, 0, 640, 176);

  const boxes = [
    { label: "CREDIT", val: String(creditVal), x: 100 },
    { label: "COUNT",  val: countVal === null ? "" : String(countVal), x: 256 },
    { label: "PAYOUT", val: String(payoutVal), x: 412 }
  ];

  boxes.forEach(function (b) {
    drawRoundRect(ctx, b.x, 18, 130, 96, 12);
    ctx.fillStyle = "#160708";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#b32424";
    ctx.stroke();

    draw7SegNumber(
      ctx,
      b.x + 118,
      43,
      30,
      46,
      8,
      b.val,
      3,
      "#ff2626",
      "rgba(255, 35, 35, 0.13)"
    );

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 22px Georgia, serif";
    ctx.fillStyle = "#c94c4c";
    ctx.fillText(b.label, b.x + 65, 146);
  });

  meterTex.needsUpdate = true;
}

// 상단 데이터 표시기 기계
const topDataCanvas = document.createElement("canvas");
topDataCanvas.width = 640;
topDataCanvas.height = 130;
const topDataCtx = topDataCanvas.getContext("2d");
const topDataTex = new THREE.CanvasTexture(topDataCanvas);

let _lastTopDataKey = "";
function drawTopDataMachine(bb, rb, cur, tot) {
  const key = `${bb}|${rb}|${cur}|${tot}`;
  if (_lastTopDataKey === key) return;
  _lastTopDataKey = key;
  const ctx = topDataCtx;
  ctx.fillStyle = "#040507";
  ctx.fillRect(0, 0, 640, 130);
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 632, 122);

  const sections = [
    { label: "BIG BONUS", val: String(bb),  x: 20,  w: 135, slots: 3, col: "#ff4757", dim: "rgba(255,71,87,0.12)" },
    { label: "REG BONUS", val: String(rb),  x: 165, w: 135, slots: 3, col: "#4dff88", dim: "rgba(77,255,136,0.12)" },
    { label: "CURRENT G", val: String(cur), x: 310, w: 150, slots: 4, col: "#ffd43b", dim: "rgba(255,212,59,0.12)" },
    { label: "TOTAL G",   val: String(tot), x: 470, w: 150, slots: 4, col: "#38bdf8", dim: "rgba(56,189,248,0.12)" }
  ];

  sections.forEach(s => {
    drawRoundRect(ctx, s.x, 14, s.w, 102, 8);
    ctx.fillStyle = "#0c0e15";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 13px Arial Black, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(s.label, s.x + s.w / 2, 28);

    const digitW = s.slots === 4 ? 23 : 27;
    const gap = 7;
    const totalW = s.slots * digitW + (s.slots - 1) * gap;
    const rightX = s.x + (s.w + totalW) / 2;
    draw7SegNumber(ctx, rightX, 50, digitW, 42, gap, s.val, s.slots, s.col, s.dim);
  });

  topDataTex.needsUpdate = true;
}

function createBonusLampTexture(mode) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#08080b";
  ctx.fillRect(0, 0, 320, 200);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (mode === "off") {
    ctx.font = "900 38px Georgia, serif";
    ctx.fillStyle = "#3d3932";
    ctx.fillText("FLASH", 160, 132);
  } else {
    const isPrem = mode === "premium";
    const bg = ctx.createRadialGradient(160, 100, 10, 160, 100, 140);
    if (isPrem) {
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(0.3, "#00f0ff");
      bg.addColorStop(0.65, "#7c3aed");
      bg.addColorStop(1, "rgba(8, 8, 11, 1)");
    } else {
      bg.addColorStop(0, "#e0f2fe");
      bg.addColorStop(0.35, "#0284c7");
      bg.addColorStop(0.7, "#1e3a8a");
      bg.addColorStop(1, "rgba(8, 8, 11, 1)");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 320, 200);

    ctx.save();
    ctx.translate(160, 80);
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 95 : 55;
      const a = (i * Math.PI) / spikes;
      const px = Math.cos(a) * r * 1.25;
      const py = Math.sin(a) * r * 0.65;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = isPrem ? "rgba(0, 240, 255, 0.4)" : "rgba(56, 189, 248, 0.45)";
    ctx.shadowColor = isPrem ? "#00ffff" : "#38bdf8";
    ctx.shadowBlur = 25;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(160, 75);
    ctx.rotate(-0.12);
    ctx.font = "italic 900 52px Arial Black, sans-serif";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 24;
    ctx.lineWidth = 7;
    ctx.strokeStyle = isPrem ? "#00f7ff" : "#0284c7";
    ctx.strokeText("LUCKY!", 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("LUCKY!", 0, 0);
    ctx.restore();

    ctx.save();
    ctx.font = "900 42px Georgia, serif";
    ctx.shadowColor = isPrem ? "#00ffff" : "#38bdf8";
    ctx.shadowBlur = 20;
    ctx.fillStyle = isPrem ? "#e0f2fe" : "#bae6fd";
    ctx.fillText("FLASH", 160, 142);
    ctx.restore();
  }
  return new THREE.CanvasTexture(canvas);
}

// =========================================================
// 7. 3D 머신 본체 & 조작부 조립
// =========================================================
const symbolMaterials = {};
["BELL", "7", "REP", "GRAPE", "BAR", "CHERRY", "JESTER"].forEach(function (sym) {
  symbolMaterials[sym] = createSymbolMaterial(sym);
});

const lampTexOff  = createBonusLampTexture("off");
const lampTexOn   = createBonusLampTexture("on");
const lampTexPrem = createBonusLampTexture("premium");

const machineGroup = new THREE.Group();
scene.add(machineGroup);

const pianoBlackMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0f, roughness: 0.22, metalness: 0.55 });
const darkInnerMat  = new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.8,  metalness: 0.15 });
const chromeMat     = new THREE.MeshStandardMaterial({ color: 0xd8dde8, roughness: 0.18, metalness: 0.92 });
const darkChromeMat = new THREE.MeshStandardMaterial({ color: 0x454a57, roughness: 0.28, metalness: 0.85 });
const redTrimMat    = new THREE.MeshStandardMaterial({ color: 0xd41c24, roughness: 0.28, metalness: 0.4 });

function addBox(parent, w, h, d, x, y, z, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const interactiveObjects = [];
function registerInteractive(mesh, actionId, label) {
  mesh.userData.actionId = actionId;
  mesh.userData.label = label || "";
  interactiveObjects.push(mesh);
}

// 각진 3D 릴 드럼
const REEL_RADIUS = 2.4;
const REEL_WIDTH  = 1.18;
const PANEL_H     = 2 * REEL_RADIUS * Math.tan(Math.PI / 21) * 1.006;
const REEL_X      = [-1.25, 0, 1.25];

const drumGroups = [];
const panelGeo = new THREE.PlaneGeometry(REEL_WIDTH, PANEL_H);
const coreCylGeo = new THREE.CylinderGeometry(REEL_RADIUS * 0.985, REEL_RADIUS * 0.985, REEL_WIDTH * 0.98, 21);
coreCylGeo.rotateZ(Math.PI / 2);

for (let r = 0; r < 3; r++) {
  const drum = new THREE.Group();
  drum.position.set(REEL_X[r], 0, 0);
  drum.add(new THREE.Mesh(coreCylGeo, darkInnerMat));

  for (let k = 0; k < 21; k++) {
    const holder = new THREE.Object3D();
    holder.rotation.x = k * STEP_RAD;
    const panel = new THREE.Mesh(panelGeo, symbolMaterials[REELS[r][k]]);
    panel.position.set(0, 0, REEL_RADIUS);
    holder.add(panel);
    drum.add(holder);
  }

  drum.rotation.x = -(reelOffset[r] + 1) * STEP_RAD;
  machineGroup.add(drum);
  drumGroups.push(drum);
}

addBox(machineGroup, 6.4, 9.75, 0.26,  0,    -0.32, -2.6, pianoBlackMat);
addBox(machineGroup, 0.42, 9.75, 5.4, -3.05, -0.32,  0,   pianoBlackMat);
addBox(machineGroup, 0.42, 9.75, 5.4,  3.05, -0.32,  0,   pianoBlackMat);
addBox(machineGroup, 6.5, 0.35, 5.4,  0,     4.55,  0,   pianoBlackMat);
addBox(machineGroup, 6.5, 0.35, 5.4,  0,    -5.05,  0,   pianoBlackMat);

addBox(machineGroup, 0.32, 9.65, 0.4, -2.98, -0.32, 2.75, chromeMat);
addBox(machineGroup, 0.32, 9.65, 0.4,  2.98, -0.32, 2.75, chromeMat);

addBox(machineGroup, 5.8, 3.3,  0.24,  0,     2.8,  2.58, pianoBlackMat);
addBox(machineGroup, 5.8, 3.9,  0.24,  0,    -3.1,  2.58, pianoBlackMat);
addBox(machineGroup, 1.06, 2.34, 0.24, -2.38, 0,    2.58, pianoBlackMat);
addBox(machineGroup, 1.06, 2.34, 0.24,  2.38, 0,    2.58, pianoBlackMat);

addBox(machineGroup, 0.06, 2.24, 0.14, -0.625, 0, 2.52, darkInnerMat);
addBox(machineGroup, 0.06, 2.24, 0.14,  0.625, 0, 2.52, darkInnerMat);

addBox(machineGroup, 3.96, 0.08, 0.12,  0,     1.14, 2.72, chromeMat);
addBox(machineGroup, 3.96, 0.08, 0.12,  0,    -1.14, 2.72, chromeMat);
addBox(machineGroup, 0.08, 2.36, 0.12, -1.94,  0,    2.72, chromeMat);
addBox(machineGroup, 0.08, 2.36, 0.12,  1.94,  0,    2.72, chromeMat);

addBox(machineGroup, 3.86, 0.035, 0.14,  0,     1.10, 2.74, redTrimMat);
addBox(machineGroup, 3.86, 0.035, 0.14,  0,    -1.10, 2.74, redTrimMat);
addBox(machineGroup, 0.035, 2.24, 0.14, -1.90,  0,    2.74, redTrimMat);
addBox(machineGroup, 0.035, 2.24, 0.14,  1.90,  0,    2.74, redTrimMat);

const topDataGroup = new THREE.Group();
topDataGroup.position.set(0, 5.25, 2.35);
machineGroup.add(topDataGroup);
addBox(topDataGroup, 5.8, 1.15, 0.55, 0, 0, 0, darkChromeMat);

const topDataMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(5.2, 0.95),
  new THREE.MeshStandardMaterial({ map: topDataTex, emissive: new THREE.Color(0xffffff), emissiveMap: topDataTex, emissiveIntensity: 0.85 })
);
topDataMesh.position.set(0, 0, 0.29);
topDataGroup.add(topDataMesh);

const headerArtTex = createHeaderArtTexture();
const headerArtMat = new THREE.MeshStandardMaterial({ map: headerArtTex, emissive: new THREE.Color(0xffffff), emissiveMap: headerArtTex, emissiveIntensity: 0.45 });
const headerArtMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(5.6, 1.48),
  headerArtMat
);
headerArtMesh.position.set(0, 3.68, 2.74);
machineGroup.add(headerArtMesh);

const topVisorGroup = new THREE.Group();
topVisorGroup.position.set(0, 2.56, 2.94);
topVisorGroup.rotation.x = 0.22;
machineGroup.add(topVisorGroup);
topVisorGroup.add(new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.78, 0.44), darkChromeMat));
const visorTex = createVisorTexture();
const visorSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.8, 0.7),
  new THREE.MeshStandardMaterial({ map: visorTex, emissive: new THREE.Color(0xffffff), emissiveMap: visorTex, emissiveIntensity: 0.42 })
);
visorSign.position.set(0, 0, 0.23);
topVisorGroup.add(visorSign);

const paytableTex = createPaytableTexture();
const paytableMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(4.8, 0.86),
  new THREE.MeshStandardMaterial({ map: paytableTex, emissive: new THREE.Color(0xffffff), emissiveMap: paytableTex, emissiveIntensity: 0.28 })
);
paytableMesh.position.set(0, 1.66, 2.72);
machineGroup.add(paytableMesh);

const leftPanelMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.84, 2.15),
  new THREE.MeshStandardMaterial({ map: leftPanelTex, emissive: new THREE.Color(0xffffff), emissiveMap: leftPanelTex, emissiveIntensity: 0.65 })
);
leftPanelMesh.position.set(-2.40, 0.04, 2.72);
machineGroup.add(leftPanelMesh);

const rightPanelMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.92, 3.16),
  new THREE.MeshStandardMaterial({ map: rightPanelTex, emissive: new THREE.Color(0xffffff), emissiveMap: rightPanelTex, emissiveIntensity: 0.48 })
);
rightPanelMesh.position.set(2.41, -0.44, 2.72);
machineGroup.add(rightPanelMesh);

const meterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(3.65, 1.00),
  new THREE.MeshStandardMaterial({ map: meterTex, emissive: new THREE.Color(0xffffff), emissiveMap: meterTex, emissiveIntensity: 0.72 })
);
meterMesh.position.set(0, -1.68, 2.72);
machineGroup.add(meterMesh);

const gogoMat = new THREE.MeshStandardMaterial({
  map: lampTexOff, emissive: new THREE.Color(0xffffff), emissiveMap: lampTexOff, emissiveIntensity: 0.24
});
const gogoMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.84), gogoMat);
gogoMesh.position.set(-2.30, -1.66, 2.73);
machineGroup.add(gogoMesh);

const lowerArtTex = createLowerArtTexture();
const lowerArtMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(5.55, 1.72),
  new THREE.MeshStandardMaterial({ map: lowerArtTex, emissive: new THREE.Color(0xffffff), emissiveMap: lowerArtTex, emissiveIntensity: 0.36 })
);
lowerArtMesh.position.set(0, -3.65, 2.74);
machineGroup.add(lowerArtMesh);

// =========================================================
// 조작부 데스크
// =========================================================
addBox(machineGroup, 6.2, 0.46, 1.3, 0, -2.54, 3.18, pianoBlackMat);
addBox(machineGroup, 6.24, 0.08, 0.1, 0, -2.30, 3.83, chromeMat);

const STOP_BTN_BASE_Z = 3.88;
const BTN_Y = -2.52;
const MAX_BET_BASE_Y = -2.26;

// 1. [1 BET 버튼]
const bet1Mesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20),
  new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: new THREE.Color(0x3b82f6), emissiveIntensity: 0.35, roughness: 0.2 })
);
bet1Mesh.rotation.x = Math.PI / 2;
bet1Mesh.position.set(-1.68, BTN_Y, STOP_BTN_BASE_Z);
machineGroup.add(bet1Mesh);
registerInteractive(bet1Mesh, "BET_1", "1 BET");

// 2. [반환(C.O.) 버튼]
const returnBtnMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20),
  new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.35, roughness: 0.2 })
);
returnBtnMesh.rotation.x = Math.PI / 2;
returnBtnMesh.position.set(-1.34, BTN_Y, STOP_BTN_BASE_Z);
machineGroup.add(returnBtnMesh);
registerInteractive(returnBtnMesh, "BET_RETURN", "반환 (C.O.)");

// 3. [스타트 레버 / 핸들]
const leverPivot = new THREE.Group();
leverPivot.position.set(-0.82, -2.52, 3.68);
machineGroup.add(leverPivot);

const leverStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.46, 16), chromeMat);
leverStem.rotation.x = Math.PI / 2;
leverStem.position.set(0, 0, 0.23);
leverPivot.add(leverStem);

const leverBall = new THREE.Mesh(
  new THREE.SphereGeometry(0.19, 20, 20),
  new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.14, metalness: 0.45 })
);
leverBall.position.set(0, 0, 0.46);
leverPivot.add(leverBall);
registerInteractive(leverBall, "LEVER", "스타트 레버");

// 4. [MAX BET 버튼]
const maxBetCanvas = document.createElement("canvas");
maxBetCanvas.width = 128; maxBetCanvas.height = 128;
const mbCtx = maxBetCanvas.getContext("2d");
mbCtx.fillStyle = "#d91818"; mbCtx.fillRect(0, 0, 128, 128);
mbCtx.fillStyle = "#ffffff"; mbCtx.font = "900 26px Arial Black, sans-serif";
mbCtx.textAlign = "center"; mbCtx.textBaseline = "middle";
mbCtx.fillText("MAX", 64, 46);
mbCtx.fillText("BET", 64, 84);
const maxBetTex = new THREE.CanvasTexture(maxBetCanvas);

const maxBetSideMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: new THREE.Color(0xff2222), emissiveIntensity: 0.25, roughness: 0.2 });
const maxBetTopMat  = new THREE.MeshStandardMaterial({ map: maxBetTex, emissive: new THREE.Color(0xff2222), emissiveIntensity: 0.35, roughness: 0.2 });

const maxBetMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.26, 0.28, 0.11, 24),
  [maxBetSideMat, maxBetTopMat, maxBetSideMat]
);
maxBetMesh.rotation.y = Math.PI / 2;
maxBetMesh.position.set(-0.32, MAX_BET_BASE_Y, 3.25);
machineGroup.add(maxBetMesh);
registerInteractive(maxBetMesh, "BET_MAX", "MAX BET");

// 5. [스톱 버튼 1, 2, 3]
const stopBtnMeshes = [];
const stopBtnMats = [];
const stopBtnX = [0.22, 0.80, 1.38];

for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.07, 24), chromeMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(stopBtnX[i], BTN_Y, STOP_BTN_BASE_Z - 0.02);
  machineGroup.add(ring);

  const bMat = new THREE.MeshStandardMaterial({
    color: 0xc0c8d8,
    roughness: 0.2,
    metalness: 0.85,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.1
  });
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), bMat);
  btn.rotation.x = Math.PI / 2;
  btn.position.set(stopBtnX[i], BTN_Y, STOP_BTN_BASE_Z);
  machineGroup.add(btn);

  stopBtnMeshes.push(btn);
  stopBtnMats.push(bMat);
  registerInteractive(btn, `STOP_${i}`, `${i + 1}번 스톱`);
}

// 6. [메달 투입구]
const coinSlotHousing = addBox(machineGroup, 0.45, 0.32, 0.55, 2.15, -2.22, 3.25, chromeMat);
addBox(machineGroup, 0.05, 0.20, 0.30, 2.15, -2.14, 3.25, darkInnerMat);
registerInteractive(coinSlotHousing, "COIN_INSERT", "메달 투입구");

addBox(machineGroup, 1.3, 0.42, 0.25, 0, -4.68, 2.75, darkInnerMat);
addBox(machineGroup, 5.4, 0.14, 1.35, 0, -4.95, 3.35, chromeMat);
addBox(machineGroup, 5.4, 0.36, 0.12, 0, -4.78, 3.98, chromeMat);
addBox(machineGroup, 0.14, 0.36, 1.35, -2.65, -4.78, 3.35, chromeMat);
addBox(machineGroup, 0.14, 0.36, 1.35,  2.65, -4.78, 3.35, chromeMat);

const trayBed = addBox(machineGroup, 5.1, 0.04, 1.15, 0, -4.87, 3.35, darkInnerMat);
registerInteractive(trayBed, "TRAY_PICK", "하접시 트레이");

const MAX_VISUAL_COINS = 400;
const coinGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.032, 16);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
const coinInstanced = new THREE.InstancedMesh(coinGeo, coinMat, MAX_VISUAL_COINS);
coinInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
machineGroup.add(coinInstanced);

const coinSlots = [];
for (let i = 0; i < MAX_VISUAL_COINS; i++) {
  const layer = Math.floor(i / 45);
  coinSlots.push({
    x: (Math.random() - 0.5) * 4.4,
    y: -4.83 + layer * 0.033,
    z: 2.95 + Math.random() * 0.85,
    rx: (Math.random() - 0.5) * 0.14,
    rz: (Math.random() - 0.5) * 0.14
  });
}

const dummyObj = new THREE.Object3D();
function updateTrayCoinsVisual() {
  const visibleCount = Math.min(trayMedals, MAX_VISUAL_COINS);
  for (let i = 0; i < MAX_VISUAL_COINS; i++) {
    if (i < visibleCount) {
      const s = coinSlots[i];
      dummyObj.position.set(s.x, s.y, s.z);
      dummyObj.rotation.set(s.rx, i * 0.7, s.rz);
      dummyObj.scale.set(1, 1, 1);
    } else {
      dummyObj.position.set(0, -20, 0);
      dummyObj.scale.set(0, 0, 0);
    }
    dummyObj.updateMatrix();
    coinInstanced.setMatrixAt(i, dummyObj.matrix);
  }
  coinInstanced.instanceMatrix.needsUpdate = true;
}

const sandGroup = new THREE.Group();
sandGroup.position.set(4.55, -0.45, 1.4);
scene.add(sandGroup);

const sandBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.35, metalness: 0.7 });
addBox(sandGroup, 1.65, 9.4, 3.6, 0, 0, 0, sandBodyMat);
addBox(sandGroup, 1.7, 9.45, 0.25, 0, 0, 1.75, chromeMat);

const sandCanvas = document.createElement("canvas");
sandCanvas.width = 256; sandCanvas.height = 420;
const sandCtx = sandCanvas.getContext("2d");
const sandTex = new THREE.CanvasTexture(sandCanvas);

let _lastSandKey = "";
function drawSandScreen() {
  const key = `${cardYen}|${bankedMedals}`;
  if (_lastSandKey === key) return;
  _lastSandKey = key;
  const ctx = sandCtx;
  ctx.fillStyle = "#090d16"; ctx.fillRect(0, 0, 256, 420);
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 408);
  ctx.textAlign = "center"; ctx.font = "bold 22px sans-serif"; ctx.fillStyle = "#94a3b8";
  ctx.fillText("IC CARD BALANCE", 128, 46);
  ctx.font = "900 42px Consolas, monospace"; ctx.fillStyle = "#38bdf8";
  ctx.fillText(`${cardYen}円`, 128, 96);
  ctx.fillStyle = "#22c55e"; ctx.font = "bold 19px sans-serif";
  ctx.fillText("20円 SLOT (46매/1,000円)", 128, 152);
  ctx.fillStyle = "#facc15"; ctx.font = "bold 22px sans-serif";
  ctx.fillText("BANKED MEDALS", 128, 224);
  ctx.font = "900 46px Consolas, monospace"; ctx.fillStyle = "#fde047";
  ctx.fillText(`${bankedMedals}매`, 128, 280);
  ctx.font = "18px sans-serif"; ctx.fillStyle = "#cbd5e1";
  ctx.fillText("정산기 컵 클릭: 보유메달 적립", 128, 355);
  sandTex.needsUpdate = true;
}

const sandScreenMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.32, 2.15),
  new THREE.MeshStandardMaterial({ map: sandTex, emissive: new THREE.Color(0xffffff), emissiveMap: sandTex, emissiveIntensity: 0.65 })
);
sandScreenMesh.position.set(0, 2.2, 1.89);
sandGroup.add(sandScreenMesh);

const billSlotMesh = addBox(sandGroup, 1.15, 0.34, 0.25, 0, 0.65, 1.88, darkInnerMat);
addBox(sandGroup, 0.85, 0.06, 0.28, 0, 0.65, 1.88, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
registerInteractive(billSlotMesh, "SAND_BILL", "지폐 투입구");

const lendBtnCanvas = document.createElement("canvas");
lendBtnCanvas.width = 256; lendBtnCanvas.height = 128;
const lbCtx = lendBtnCanvas.getContext("2d");
lbCtx.fillStyle = "#16a34a"; lbCtx.fillRect(0, 0, 256, 128);
lbCtx.strokeStyle = "#86efac"; lbCtx.lineWidth = 8; lbCtx.strokeRect(4, 4, 248, 120);
lbCtx.fillStyle = "#ffffff";
lbCtx.textAlign = "center"; lbCtx.textBaseline = "middle";
lbCtx.font = "900 44px 'Malgun Gothic', sans-serif";
lbCtx.fillText("메달 대출", 128, 52);
lbCtx.font = "bold 26px 'Malgun Gothic', sans-serif";
lbCtx.fillStyle = "#dcfce7";
lbCtx.fillText("(46매)", 128, 96);
const lendBtnTex = new THREE.CanvasTexture(lendBtnCanvas);

const lendSideMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 });
const lendFrontMat = new THREE.MeshStandardMaterial({
  map: lendBtnTex,
  emissive: new THREE.Color(0xffffff),
  emissiveMap: lendBtnTex,
  emissiveIntensity: 0.35,
  roughness: 0.25
});

const lendBtnMesh = addBox(sandGroup, 1.18, 0.56, 0.26, 0, -0.15, 1.88, [
  lendSideMat, lendSideMat, lendSideMat, lendSideMat, lendFrontMat, lendSideMat
]);
registerInteractive(lendBtnMesh, "SAND_LEND", "메달 대출 (46매)");

const counterCupGroup = new THREE.Group();
counterCupGroup.position.set(0, -3.45, 1.62);
sandGroup.add(counterCupGroup);

const cupRim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.58, 0.48, 0.65, 24, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide })
);
cupRim.position.set(0, 0, 0);
counterCupGroup.add(cupRim);

const cupBottom = new THREE.Mesh(
  new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24),
  new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.5 })
);
cupBottom.position.set(0, -0.32, 0);
counterCupGroup.add(cupBottom);
registerInteractive(cupRim, "SAND_COUNT", "정산기");

const walletMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.45, 0.26, 1.05),
  new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.5 })
);
walletMesh.position.set(-4.75, -5.08, 3.6);
walletMesh.rotation.y = 0.35;
scene.add(walletMesh);
registerInteractive(walletMesh, "WALLET", "지갑 (현금 투입)");

const noteBookMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.55, 0.14, 1.95),
  new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 })
);
noteBookMesh.position.set(-4.85, -5.14, 1.85);
noteBookMesh.rotation.y = -0.22;
scene.add(noteBookMesh);
registerInteractive(noteBookMesh, "NOTEBOOK", "설정 추리 노트");

// =========================================================
// 8. 카메라 & 마우스/모바일 터치 인터랙션
// =========================================================
const CAM_PRESETS = [
  { name: "시점: 정면 플레이", pos: [0.6,  0.25, 18.2], target: [0.3,  0.25, 0.5] },
  { name: "시점: 릴 메오시",   pos: [0.0,  0.05, 10.2], target: [0.0,  0.0,  1.4] },
  { name: "시점: 하접시·샌드", pos: [2.2, -1.6,  13.5], target: [1.4, -2.4,  2.0] },
  { name: "시점: 방 전체 보기", pos: [-2.4, 1.4, 19.8], target: [0.0, -0.2,  0.8] }
];

let camIdx = 0;
let isDragging = false;
let prevMouse = { x: 0, y: 0 };
let dragYaw = 0;
let dragPitch = 0;
let zoomOffset = 0;

// 모바일 멀티터치(핀치 줌) 추적용
const activePointers = new Map();
let prevPinchDist = null;

function getMobileExtraDist() {
  const aspect = window.innerWidth / window.innerHeight;
  // 세로 화면(모바일)일수록 기기가 한눈에 들어오도록 자동으로 뒤로 물러남
  if (aspect < 1) {
    return Math.min(18, (1 / aspect - 1) * 12.5 + 3.5);
  }
  return 0;
}

const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2();

function getIntersectedObject(clientX, clientY) {
  mouseNDC.x = (clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  const hits = raycaster.intersectObjects(interactiveObjects, false);
  return hits.length > 0 ? hits[0].object : null;
}

container.addEventListener("pointerdown", function (e) {
  sound.unlock();
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  // 두 손가락 터치 시작 시 핀치 줌 모드로 전환
  if (activePointers.size === 2) {
    isDragging = false;
    const pts = Array.from(activePointers.values());
    prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    return;
  }

  const hit = getIntersectedObject(e.clientX, e.clientY);
  if (hit) {
    handle3DObjectDown(hit.userData.actionId);
    return;
  }

  isDragging = true;
  prevMouse = { x: e.clientX, y: e.clientY };
});

container.addEventListener("pointermove", function (e) {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  // 두 손가락 핀치 줌
  if (activePointers.size === 2) {
    hoverLabel.classList.add("hidden");
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (prevPinchDist !== null) {
      const delta = prevPinchDist - dist;
      zoomOffset = Math.max(-7.5, Math.min(10.0, zoomOffset + delta * 0.035));
    }
    prevPinchDist = dist;
    return;
  }

  // 한 손가락 / 마우스 드래그 회전
  if (isDragging) {
    hoverLabel.classList.add("hidden");
    const dx = e.clientX - prevMouse.x;
    const dy = e.clientY - prevMouse.y;
    prevMouse = { x: e.clientX, y: e.clientY };

    const sens = e.pointerType === "touch" ? 0.0042 : 0.0055;
    dragYaw   = Math.max(-0.95, Math.min(0.95, dragYaw - dx * sens));
    dragPitch = Math.max(-0.35, Math.min(0.45, dragPitch + dy * sens * 0.9));
    return;
  }

  // 마우스 호버 라벨 (터치에서는 숨김)
  if (e.pointerType !== "mouse") return;
  const hit = getIntersectedObject(e.clientX, e.clientY);
  if (hit && hit.userData.label) {
    container.style.cursor = "pointer";
    if (hit.userData.actionId === "TRAY_PICK") {
      hoverLabel.textContent = `하접시 트레이 (${trayMedals}매)`;
    } else {
      hoverLabel.textContent = hit.userData.label;
    }
    hoverLabel.style.left = `${e.clientX}px`;
    hoverLabel.style.top = `${e.clientY}px`;
    hoverLabel.classList.remove("hidden");
  } else {
    container.style.cursor = "grab";
    hoverLabel.classList.add("hidden");
  }
});

container.addEventListener("pointerleave", function () {
  hoverLabel.classList.add("hidden");
});

function handlePointerEnd(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) prevPinchDist = null;
  if (activePointers.size === 0) {
    isDragging = false;
    holdingCoinInsert = false;
    for (let i = 0; i < 3; i++) {
      if (holdingStop[i]) releaseStop(i);
    }
  }
}

window.addEventListener("pointerup", handlePointerEnd);
window.addEventListener("pointercancel", handlePointerEnd);

container.addEventListener("wheel", function (e) {
  e.preventDefault();
  zoomOffset = Math.max(-6.5, Math.min(8.0, zoomOffset + e.deltaY * 0.008));
}, { passive: false });

function updateCamera() {
  const preset = CAM_PRESETS[camIdx];
  const baseRadius = Math.hypot(preset.pos[0] - preset.target[0], preset.pos[2] - preset.target[2]);
  const radius = Math.max(6.2, baseRadius + getMobileExtraDist() + zoomOffset);
  const baseYaw = Math.atan2(preset.pos[0] - preset.target[0], preset.pos[2] - preset.target[2]);

  const yaw = baseYaw + dragYaw;
  const targetX = preset.target[0] + Math.sin(yaw) * radius;
  const targetZ = preset.target[2] + Math.cos(yaw) * radius;
  const targetY = preset.pos[1] + dragPitch * 4.8;

  camera.position.x += (targetX - camera.position.x) * 0.14;
  camera.position.y += (targetY - camera.position.y) * 0.14;
  camera.position.z += (targetZ - camera.position.z) * 0.14;
  camera.lookAt(preset.target[0], preset.target[1], preset.target[2]);
}

camera.position.set(
  CAM_PRESETS[0].pos[0],
  CAM_PRESETS[0].pos[1],
  CAM_PRESETS[0].pos[2] + getMobileExtraDist()
);
camera.lookAt(CAM_PRESETS[0].target[0], CAM_PRESETS[0].target[1], CAM_PRESETS[0].target[2]);

// =========================================================
// 9. 게임 경제 & 슬롯 로직
// =========================================================
function addPayoutMedals(amount, playSoundFlag) {
  if (amount <= 0) return;
  lastPayout = amount;

  const spaceInCredit = 50 - credit;
  const toCredit = Math.min(amount, spaceInCredit);
  const overflowToTray = amount - toCredit;

  credit += toCredit;
  trayMedals += overflowToTray;

  if (playSoundFlag) {
    if (toCredit > 0) sound.playPayout(toCredit, false);
    if (overflowToTray > 0) {
      sound.playCoinDrop(overflowToTray);
    }
  }
  updateTrayCoinsVisual();
}

function insertOneCoinFromTray() {
  if (isBusy()) {
    holdingCoinInsert = false;
    return false;
  }
  if (trayMedals <= 0) {
    setGuide("하접시에 메달이 없습니다! 샌드에서 <b>메달 대출</b>을 누르세요.");
    holdingCoinInsert = false;
    return false;
  }

  const anyBusy = isBusy();
  const maxAllowed = getMaxBet();

  if (!anyBusy && currentBet < maxAllowed) {
    trayMedals -= 1;
    currentBet += 1;
    isReplayReady = false;
    armLever();
    sound.playCoinInsert();
    updateTrayCoinsVisual();
    if (currentBet >= maxAllowed) {
      setGuide(`직접 투입 ${currentBet} BET 완료! 레버를 당기거나 코인을 더 넣어 크레딧을 채우세요.`);
    } else {
      setGuide(`직접 투입 ${currentBet} BET! (${maxAllowed}매까지 배팅 후 크레딧 적립)`);
    }
    refreshAllDisplays();
    return true;
  }

  if (credit >= 50) {
    setGuide("크레딧이 50매로 가득 찼습니다!");
    holdingCoinInsert = false;
    return false;
  }

  trayMedals -= 1;
  credit += 1;
  sound.playCoinInsert();
  updateTrayCoinsVisual();
  refreshAllDisplays();
  return true;
}

function handle3DObjectDown(actionId) {
  if (actionId === "WALLET" || actionId === "SAND_BILL") {
    if (walletCash < 1000) {
      setGuide("지갑의 현금을 모두 사용했습니다!");
      return;
    }
    walletCash -= 1000;
    totalSpentYen += 1000;
    cardYen += 1000;
    sound.playBillIn();
    setGuide("1,000円 투입 완료! 샌드의 <b>메달 대출</b> 버튼을 누르세요.");
    refreshAllDisplays();

  } else if (actionId === "SAND_LEND") {
    if (cardYen < 1000) {
      setGuide("IC카드 잔액이 부족합니다!");
      return;
    }
    cardYen -= 1000;
    trayMedals += 46;
    sound.playCoinDrop(16);
    updateTrayCoinsVisual();
    setGuide("메달 46매 대출 완료! 메달 투입구를 <b>꾹 누르면</b> 코인이 연속 투입됩니다.");
    refreshAllDisplays();

  } else if (actionId === "SAND_COUNT") {
    if (trayMedals <= 0) {
      setGuide("하접시에 정산할 메달이 없습니다.");
      return;
    }
    const moved = trayMedals;
    bankedMedals += moved;
    trayMedals = 0;
    sound.playCoinDrop(10);
    updateTrayCoinsVisual();
    setGuide(`하접시 ${moved}매를 정산기로 적립했습니다!`);
    refreshAllDisplays();

  } else if (actionId === "COIN_INSERT" || actionId === "TRAY_PICK") {
    if (insertOneCoinFromTray()) {
      holdingCoinInsert = true;
      coinInsertTimer = 0.22;
    }

  } else if (actionId === "BET_1") {
    bet1Anim = 1;
    doBetOneStep();

  } else if (actionId === "BET_RETURN") {
    payoutBtnAnim = 1;
    const anyBusy = isBusy();
    if (anyBusy) return;
    if (credit > 0) {
      const returned = credit;
      credit = 0;
      trayMedals += returned;
      sound.playCoinDrop(Math.min(returned, 10));
      updateTrayCoinsVisual();
      setGuide(`크레딧 ${returned}매가 반환되어 하접시로 떨어졌습니다.`);
      refreshAllDisplays();
    } else {
      setGuide("반환할 크레딧이 없습니다.");
    }

  } else if (actionId === "BET_MAX") {
    maxBetAnim = 1;
    doBetMax();

  } else if (actionId === "LEVER") {
    doLever();

  } else if (actionId.startsWith("STOP_")) {
    const idx = Number(actionId.split("_")[1]);
    pressStop(idx);

  } else if (actionId === "NOTEBOOK") {
    openNotebookModal();
  }
}

function setGuide(htmlText) {
  if (!guideEnabled) return;
  guideBar.innerHTML = htmlText;
}

function getVisible(reelIdx, pos) {
  const strip = REELS[reelIdx];
  return [strip[pos], strip[(pos + 1) % 21], strip[(pos + 2) % 21]];
}

function isConnectedCherry(leftVis, midVis) {
  if (leftVis[0] === "CHERRY") return midVis[0] === "CHERRY" || midVis[1] === "CHERRY";
  if (leftVis[2] === "CHERRY") return midVis[1] === "CHERRY" || midVis[2] === "CHERRY";
  return false;
}

function hasLine(posArr, s0, s1, s2, lines) {
  const checkLines = lines || PAYLINES_3;
  const g = [
    getVisible(0, posArr[0]),
    getVisible(1, posArr[1]),
    getVisible(2, posArr[2])
  ];
  return checkLines.some(line => g[0][line[0]] === s0 && g[1][line[1]] === s1 && g[2][line[2]] === s2);
}

function canCompleteTuple(testPos, decidedMask, targetTuple, lines) {
  return lines.some(line => {
    for (let r = 0; r < 3; r++) {
      if (decidedMask[r] && getVisible(r, testPos[r])[line[r]] !== targetTuple[r]) return false;
    }
    return true;
  });
}

function hasAnyWinLine(posArr, lines) {
  return (
    hasLine(posArr, "GRAPE", "GRAPE", "GRAPE", lines) ||
    hasLine(posArr, "REP", "REP", "REP", lines) ||
    hasLine(posArr, "BELL", "BELL", "BELL", lines) ||
    hasLine(posArr, "JESTER", "JESTER", "JESTER", lines) ||
    hasLine(posArr, "7", "7", "7", PAYLINES_3) ||
    hasLine(posArr, "7", "7", "BAR", PAYLINES_3) ||
    hasLine(posArr, "BAR", "BAR", "BAR", PAYLINES_3)
  );
}

function refreshAllDisplays() {
  const now = performance.now() / 1000;
  const anyBusy = isBusy();
  const displayBet = anyBusy ? activeBet : currentBet;

  hudCashEl.textContent = walletCash.toLocaleString();
  hudCardEl.textContent = cardYen.toLocaleString();
  hudBankEl.textContent = bankedMedals.toLocaleString();

  drawTopDataMachine(bbCount, rbCount, currentGames, totalGames);

  drawLeftBetPanel(displayBet);
  drawMeterPanel(credit, (bonusMode !== null || bonusGained > 0) ? bonusGained : null, lastPayout);
  drawRightStatusPanel({
    startLit: !anyBusy && currentBet > 0 && now >= leverReadyAt,
    replayLit: isReplayReady,
    waitLit: pendingWaitSpin,
    insertLit: !anyBusy && currentBet === 0 && credit < 3
  });
  drawSandScreen();
  updateQuickButtonsUI(); // ← 이 줄이 있어야 코인 투입·리플레이 시 즉시 파란색 START로 바뀝니다!
  if (!anyBusy) saveGameState();
}

function turnOnLamp(playSound) {
  isLampOn = true;
  const tex = isPremiumLamp ? lampTexPrem : lampTexOn;
  gogoMat.map = tex;
  gogoMat.emissiveMap = tex;
  gogoMat.emissiveIntensity = 1.65;
  gogoMat.needsUpdate = true;

  gogoLight.color.setHex(isPremiumLamp ? 0x00f0ff : 0x0ea5e9);
  gogoLight.intensity = 2.6;

  if (playSound && willPlayImpact) {
    sound.playImpactFlash();
  }
  refreshAllDisplays();
}

function turnOffLamp() {
  isLampOn = false;
  isPremiumLamp = false;
  willPlayImpact = false;
  gogoMat.map = lampTexOff;
  gogoMat.emissiveMap = lampTexOff;
  gogoMat.emissiveIntensity = 0.24;
  gogoMat.needsUpdate = true;
  gogoLight.intensity = 0;
  refreshAllDisplays();
}

function rollFlag() {
  if (bonusMode !== null) return "BONUS_GRAPE";

  if (pendingBonus !== null && activeBet === 1) {
    const r = Math.random();
    if (r < 0.08) return "REPLAY";
    if (r < 0.16) return "GRAPE";
    return "MISS";
  }

  const table = hiddenSetting.table;
  const roll = Math.floor(Math.random() * 65536);
  let sum = 0;
  for (let i = 0; i < table.length; i++) {
    sum += table[i].weight;
    if (roll < sum) {
      const picked = table[i].flag;
      if (pendingBonus !== null && (BIG_FLAGS.includes(picked) || REG_FLAGS.includes(picked))) {
        return "MISS";
      }
      return picked;
    }
  }
  return "MISS";
}

function findBestStopPos(reelIdx, basePos) {
  const remainingUndecided = isDecided.filter(d => !d).length;
  const isLastReel = remainingUndecided === 1;
  const activeLines = getActiveLines(activeBet);

  const candidates = [];
  for (let slip = 0; slip <= 4; slip++) {
    candidates.push((basePos - slip + 21) % 21);
  }

  if (currentFlag === "BONUS_GRAPE") {
    const nextDecided = [...isDecided];
    nextDecided[reelIdx] = true;
    for (const pos of candidates) {
      const testPos = [...reelPos];
      testPos[reelIdx] = pos;
      if (canCompleteTuple(testPos, nextDecided, ["GRAPE", "GRAPE", "GRAPE"], PAYLINES_3)) return pos;
    }
    return candidates[0];
  }

  if (reelIdx === 0) {
    if (currentFlag === "MID_CHERRY_BIG") {
      for (const pos of candidates) {
        if (getVisible(0, pos)[1] === "CHERRY") return pos;
      }
    } else if (["CHERRY", "CHERRY_BIG", "CHERRY_REG"].includes(currentFlag)) {
      for (const pos of candidates) {
        const vis = getVisible(0, pos);
        if (vis[0] === "CHERRY" || vis[2] === "CHERRY") return pos;
      }
    }
  }

  if (reelIdx === 1 && isDecided[0]) {
    const leftVis = getVisible(0, reelPos[0]);
    const hasLeftCornerCherry = leftVis[0] === "CHERRY" || leftVis[2] === "CHERRY";
    if (hasLeftCornerCherry) {
      if (currentFlag === "CHERRY") {
        for (const pos of candidates) {
          if (isConnectedCherry(leftVis, getVisible(1, pos))) return pos;
        }
      }
      if (currentFlag === "CHERRY_BIG" || currentFlag === "CHERRY_REG") {
        for (const pos of candidates) {
          const connected = isConnectedCherry(leftVis, getVisible(1, pos));
          if (isSingleCherryPattern && !connected) return pos;
          if (!isSingleCherryPattern && connected) return pos;
        }
      }
    }
  }

  const canAlignBonus =
    isLampOn &&
    pendingBonus !== null &&
    ["MISS", "SOLO_BIG", "SOLO_REG"].includes(currentFlag);

  if (canAlignBonus) {
    const targetTuple = pendingBonus === "REG" ? ["7", "7", "BAR"] : ["7", "7", "7"];
    const nextDecided = [...isDecided];
    nextDecided[reelIdx] = true;

    for (const pos of candidates) {
      const vis = getVisible(reelIdx, pos);
      if (reelIdx === 0 && vis.includes("CHERRY")) continue;
      const testPos = [...reelPos];
      testPos[reelIdx] = pos;
      if (canCompleteTuple(testPos, nextDecided, targetTuple, PAYLINES_3)) return pos;
    }
  }
  // 보너스 당첨 게임(후점등 전)에 BAR를 노리면 BAR-BAR-BAR 리치메 정렬
  const canAlignBarReach =
    !isLampOn &&
    pendingBonus !== null &&
    ["SOLO_BIG", "SOLO_REG"].includes(currentFlag);

  if (canAlignBarReach) {
    const nextDecided = [...isDecided];
    nextDecided[reelIdx] = true;
    for (const pos of candidates) {
      const vis = getVisible(reelIdx, pos);
      if (reelIdx === 0 && vis.includes("CHERRY")) continue;
      const testPos = [...reelPos];
      testPos[reelIdx] = pos;
      if (canCompleteTuple(testPos, nextDecided, ["BAR", "BAR", "BAR"], PAYLINES_3)) return pos;
    }
  }

  const roleMap = {
    GRAPE: "GRAPE",
    REPLAY: "REP",
    BELL: "BELL",
    JESTER: "JESTER",
    JESTER_BIG: "JESTER",
    JESTER_REG: "JESTER"
  };

  if (roleMap[currentFlag]) {
    const sym = roleMap[currentFlag];
    const nextDecided = [...isDecided];
    nextDecided[reelIdx] = true;
    for (const pos of candidates) {
      const vis = getVisible(reelIdx, pos);
      if (reelIdx === 0 && vis.includes("CHERRY")) continue;
      const testPos = [...reelPos];
      testPos[reelIdx] = pos;
      if (canCompleteTuple(testPos, nextDecided, [sym, sym, sym], activeLines)) return pos;
    }
  }

  for (const pos of candidates) {
    const vis = getVisible(reelIdx, pos);
    const isCherryFlag = ["MID_CHERRY_BIG", "CHERRY", "CHERRY_BIG", "CHERRY_REG"].includes(currentFlag);
    if (reelIdx === 0 && !isCherryFlag && vis.includes("CHERRY")) continue;
    if (isLastReel) {
      const testPos = [...reelPos];
      testPos[reelIdx] = pos;
      if (!hasAnyWinLine(testPos, activeLines)) return pos;
    } else {
      return pos;
    }
  }
  return candidates[0];
}

function doBetOneStep() {
  const anyBusy = isBusy();
  if (anyBusy) return;
  const maxAllowed = getMaxBet();
  if (currentBet >= maxAllowed) {
    setGuide(`이미 최대 배팅(${maxAllowed}매) 상태입니다.`);
    return;
  }
  if (credit < 1) {
    setGuide("크레딧이 부족합니다! 메달 투입구를 클릭하세요.");
    return;
  }
  sound.playBet();
  credit -= 1;
  currentBet += 1;
  isReplayReady = false;
  armLever();
  setGuide(`1배팅 추가! 현재 ${currentBet}매 배팅됨. 레버를 당기세요.`);
  refreshAllDisplays();
}

function doBetMax() {
  const anyBusy = isBusy();
  if (anyBusy) return;
  const targetLimit = getMaxBet();
  const needed = targetLimit - currentBet;
  if (needed <= 0) return;

  const take = Math.min(credit, needed);
  if (take <= 0) {
    setGuide("크레딧이 부족합니다! 메달 투입구를 클릭해 코인을 넣으세요.");
    return;
  }
  sound.playBet(take);
  credit -= take;
  currentBet += take;
  isReplayReady = false;
  armLever();
  setGuide(`MAX BET 완료 (${currentBet}매)! 레버를 클릭하세요.`);
  refreshAllDisplays();
}

function startActualReelSpin() {
  const now = performance.now() / 1000;
  stopReadyAt = now + DELAY_LEVER_TO_STOP;
  stopRefreshPending = true;
  sound.playLever();
  sound.startReelSpin();

  if (bonusMode === null && pendingBonus === null) {
    currentGames += 1;
    totalGames += 1;
  }

  currentFlag = rollFlag();
  isSingleCherryPattern = false;

  if (bonusMode !== null) {
    setGuide(`🎵 ${bonusMode} BONUS 회전 중!`);
  } else if (pendingBonus === null) {
    if (BIG_FLAGS.includes(currentFlag)) {
      pendingBonus = "BIG";
      isPremiumLamp = (currentFlag === "MID_CHERRY_BIG" || Math.random() < 0.15);
      willPlayImpact = Math.random() < 0.5;
      if (currentFlag === "CHERRY_BIG") isSingleCherryPattern = Math.random() < 0.7;

      if (currentFlag === "SOLO_BIG" && Math.random() < 0.25) {
        turnOnLamp(true);
        setGuide("⚡ 선점등!! LUCKY! FLASH 점등!");
      } else {
        setGuide("회전 중... 스톱 버튼을 클릭해 멈추세요.");
      }
    } else if (REG_FLAGS.includes(currentFlag)) {
      pendingBonus = "REG";
      isPremiumLamp = false;
      willPlayImpact = Math.random() < 0.5;
      if (currentFlag === "CHERRY_REG") isSingleCherryPattern = Math.random() < 0.7;

      if (currentFlag === "SOLO_REG" && Math.random() < 0.25) {
        turnOnLamp(true);
        setGuide("⚡ 선점등!! LUCKY! FLASH 점등!");
      } else {
        setGuide("회전 중... 스톱 버튼을 클릭해 멈추세요.");
      }
    } else {
      setGuide("회전 중... 스톱 버튼을 클릭해 멈추세요.");
    }
  } else {
    setGuide("보너스 대기 중! 스톱 버튼으로 7-7-7 / 7-7-BAR 맞추기!");
  }

  for (let i = 0; i < 3; i++) {
    reelOffset[i] = reelPos[i];
    isDecided[i] = false;
    reelState[i] = "spinning";
  }
  saveGameState();
  refreshAllDisplays();
}

function doLever() {
  const anyBusy = isBusy();
  if (anyBusy) return;
  if (currentBet === 0) {
    setGuide("먼저 코인을 넣거나 MAX BET 버튼을 눌러 배팅하세요.");
    return;
  }
    if (bonusMode !== null && currentBet !== getMaxBet()) {
    setGuide("보너스 중에는 MAX BET(2매)으로만 돌릴 수 있습니다.");
    return;
  }

  const now = performance.now() / 1000;
  if (now < leverReadyAt) return;

  leverAnim = 1; // 레버를 당긴 순간에만 1회 작동
  holdingCoinInsert = false; // 릴 회전 시작 시 코인 연속 투입 강제 중단

  activeBet = currentBet;
  currentBet = 0;
  isReplayReady = false;
  spinEvaluated = false;
  waitingReleaseForEval = false;
  lastPayout = 0;
  if (bonusMode === null) bonusGained = 0;

  // 레버 온 후 무조건 1초 대기 후 회전 시작
  pendingWaitSpin = true;
  waitReleaseAt = now + WAIT_SECONDS;
  setGuide(`⏳ WAIT 중... (${WAIT_SECONDS.toFixed(1)}초 후 회전 시작)`);
  saveGameState();
  refreshAllDisplays();
}

function checkSevenTenpai() {
  if (isDecided.filter(Boolean).length !== 2) return false;
  return PAYLINES_3.some(line => {
    let sevenCount = 0;
    for (let r = 0; r < 3; r++) {
      if (isDecided[r] && getVisible(r, reelPos[r])[line[r]] === "7") sevenCount++;
    }
    return sevenCount === 2;
  });
}

function pressStop(index) {
  if (reelState[index] !== "spinning") return;
  const now = performance.now() / 1000;
  if (now < stopReadyAt) return;
  sound.playStop();
  holdingStop[index] = true;

  const basePos = ((Math.floor(reelOffset[index]) % 21) + 21) % 21;
  const targetPos = findBestStopPos(index, basePos);
  reelPos[index] = targetPos;
  isDecided[index] = true;
  remainingDist[index] = (reelOffset[index] - targetPos + 21) % 21;

  saveGameState();

  if (checkSevenTenpai()) sound.playTenpai();

  reelState[index] = "stopping";
  refreshAllDisplays();
}

function releaseStop(index) {
  holdingStop[index] = false;
  if (waitingReleaseForEval && !holdingStop.includes(true) && !spinEvaluated) {
    waitingReleaseForEval = false;
    spinEvaluated = true;
    evaluateSpin();
  }
}

function evaluateSpin() {
  const activeLines = getActiveLines(activeBet);

  if (bonusMode !== null) {
    addPayoutMedals(14, true);
    bonusGained += 14;
    if (bonusGained >= bonusTarget) {
      const ended = bonusMode;
      const net = ended === "BIG" ? 240 : 96;
      bonusMode = null;
      sound.stopBonusBGM();
      bonusHeaderLight.intensity = 0;
      headerArtMat.emissiveIntensity = 0.45;
      setGuide(`🏆 ${ended} BONUS 종료! (순증 +${net}매)`);
    } else {
      const leftSpins = Math.ceil((bonusTarget - bonusGained) / 14);
      setGuide(`🎵 ${bonusMode} 진행 중! 획득 ${bonusGained}/${bonusTarget}매 (남은 ${leftSpins}회전)`);
    }
    refreshAllDisplays();
    return;
  }

  if (pendingBonus === "BIG" && hasLine(reelPos, "7", "7", "7", PAYLINES_3)) {
    bbCount += 1;
    currentGames = 0;
    pendingBonus = null;
    turnOffLamp();
    bonusMode = "BIG";
    bonusGained = 0;
    bonusTarget = 280;
    const fanfareMs = sound.playFanfare("BIG");
    sound.startBonusBGM("BIG", fanfareMs);
    setGuide("🔥 BIG BONUS 시작! MAX BET(2매)으로 240매를 획득하세요!");
    refreshAllDisplays();
    return;
  }

  if (pendingBonus === "REG" && hasLine(reelPos, "7", "7", "BAR", PAYLINES_3)) {
    rbCount += 1;
    currentGames = 0;
    pendingBonus = null;
    turnOffLamp();
    bonusMode = "REG";
    bonusGained = 0;
    bonusTarget = 112;
    const fanfareMs = sound.playFanfare("REG");
    sound.startBonusBGM("REG", fanfareMs);
    setGuide("✨ REG BONUS 시작! MAX BET(2매)으로 96매를 획득하세요!");
    refreshAllDisplays();
    return;
  }

  let payout = 0;
  let nextHint = credit >= 3 ? "다음 회전: MAX BET 버튼을 누르세요." : "크레딧 부족: 메달 투입구를 클릭하세요.";

  const leftVis = getVisible(0, reelPos[0]);
  const midVis = getVisible(1, reelPos[1]);
  const connected = isConnectedCherry(leftVis, midVis);

  if (hasLine(reelPos, "REP", "REP", "REP", activeLines)) {
    currentBet = activeBet;
    isReplayReady = true;
    armLever();
    sound.playReplay();
    nextHint = "🔵 리플레이! 메달 투입 없이 레버를 클릭하세요.";
  } else if (hasLine(reelPos, "BELL", "BELL", "BELL", activeLines)) {
    payout = 14;
    nextHint = "🔔 벨 당첨 (+14매)! " + nextHint;
  } else if (hasLine(reelPos, "JESTER", "JESTER", "JESTER", activeLines)) {
    payout = 10;
    nextHint = "🃏 제스터 정렬 (+10매)! " + nextHint;
  } else if (hasLine(reelPos, "GRAPE", "GRAPE", "GRAPE", activeLines)) {
    payout = 8;
    nextHint = "🍇 포도 당첨 (+8매)! " + nextHint;
  } else if (leftVis[1] === "CHERRY") {
    payout = 2;
    nextHint = "🔥 중단 체리 (+2매)! " + nextHint;
  } else if ((leftVis[0] === "CHERRY" || leftVis[2] === "CHERRY")) {
    payout = 4;
    nextHint = (connected ? "🍒 연체리 (+4매)! " : "🍒 단체리 (+4매)! ") + nextHint;
  }

  if (payout > 0) addPayoutMedals(payout, true);

  if (pendingBonus !== null && !isLampOn) {
    turnOnLamp(true);
    if (hasLine(reelPos, "BAR", "BAR", "BAR", PAYLINES_3)) {
      nextHint = "🔥 BAR 조로이(리치메)!! LUCKY! FLASH 확정 점등!";
    } else {
      nextHint = "💙 LUCKY! FLASH 점등! 보너스를 맞추세요!";
    }
  } else if (isLampOn && pendingBonus !== null && !isReplayReady) {
    nextHint = "💙 점등 중! 1배팅 또는 MAX BET 후 보너스를 정렬하세요!";
  }

  setGuide(nextHint);
  refreshAllDisplays();
}

// =========================================================
// 10. 60fps 3D 애니메이션 루프
// =========================================================
let lastFrameTime = null;

function animate(nowMs) {
  requestAnimationFrame(animate);
  if (typeof nowMs !== "number") return;

  if (lastFrameTime === null) lastFrameTime = nowMs;
  const dt = Math.min((nowMs - lastFrameTime) / 1000, 0.05);
  lastFrameTime = nowMs;
  const nowSec = nowMs / 1000;

  if (leverRefreshPending && nowSec >= leverReadyAt) {
    leverRefreshPending = false;
    refreshAllDisplays();
  }

  if (stopRefreshPending && nowSec >= stopReadyAt) {
    stopRefreshPending = false;
    refreshAllDisplays();
  }

  if (pendingWaitSpin && nowSec >= waitReleaseAt) {
    pendingWaitSpin = false;
    startActualReelSpin();
  }

  if (holdingCoinInsert) {
    coinInsertTimer -= dt;
    if (coinInsertTimer <= 0) {
      coinInsertTimer = 0.075;
      insertOneCoinFromTray();
    }
  }

  for (let i = 0; i < 3; i++) {
    let bounceRad = 0;
    if (reelState[i] === "spinning") {
      reelOffset[i] = (reelOffset[i] - REEL_SPEED * dt + 210) % 21;
    } else if (reelState[i] === "stopping") {
      const step = REEL_SPEED * dt;
      remainingDist[i] -= step;
      if (remainingDist[i] <= 0) {
        reelOffset[i] = reelPos[i];
        reelState[i] = "bouncing";
        bounceTimer[i] = 0;
        const stillMoving = reelState.some(s => s === "spinning" || s === "stopping");
        if (!stillMoving) sound.stopReelSpin();
        if (!stillMoving && !spinEvaluated) {
          if (holdingStop.includes(true)) {
            waitingReleaseForEval = true;
          } else {
            spinEvaluated = true;
            evaluateSpin();
          }
        }
      } else {
        reelOffset[i] = (reelOffset[i] - step + 210) % 21;
      }
    } else if (reelState[i] === "bouncing") {
      bounceTimer[i] += dt;
      const duration = 0.08;
      if (bounceTimer[i] >= duration) {
        reelState[i] = "idle";
        refreshAllDisplays();
      } else {
        const p = bounceTimer[i] / duration;
        bounceRad = Math.sin(p * Math.PI) * 0.046;
      }
    }

    drumGroups[i].rotation.x = -(reelOffset[i] + 1) * STEP_RAD + bounceRad;
    const canStopNow = reelState[i] === "spinning" && nowSec >= stopReadyAt;
    stopBtnMats[i].emissiveIntensity = canStopNow ? 0.95 : 0.1;
    const targetZ = holdingStop[i] ? STOP_BTN_BASE_Z - 0.06 : STOP_BTN_BASE_Z;
    stopBtnMeshes[i].position.z += (targetZ - stopBtnMeshes[i].position.z) * 0.4;
  }

  if (bet1Anim > 0) {
    bet1Anim = Math.max(0, bet1Anim - dt * 8);
    bet1Mesh.position.z = STOP_BTN_BASE_Z - Math.sin(bet1Anim * Math.PI) * 0.05;
  }
  if (maxBetAnim > 0) {
    maxBetAnim = Math.max(0, maxBetAnim - dt * 8);
    maxBetMesh.position.y = MAX_BET_BASE_Y - Math.sin(maxBetAnim * Math.PI) * 0.04;
  }
  if (payoutBtnAnim > 0) {
    payoutBtnAnim = Math.max(0, payoutBtnAnim - dt * 8);
    returnBtnMesh.position.z = STOP_BTN_BASE_Z - Math.sin(payoutBtnAnim * Math.PI) * 0.05;
  }
  if (leverAnim > 0) {
    leverAnim = Math.max(0, leverAnim - dt * 6);
    leverPivot.rotation.x = Math.sin(leverAnim * Math.PI) * 0.55;
  }

  if (isLampOn) {
    lampPulseTime += dt * 4.5;
    gogoLight.intensity = 2.25 + Math.sin(lampPulseTime) * 0.5;
    if (isPremiumLamp) {
      gogoLight.color.setHSL(0.52 + Math.sin(lampPulseTime * 0.6) * 0.18, 1.0, 0.58);
    }
  }

  if (bonusMode !== null) {
    bonusFlashTime += dt * (bonusMode === "BIG" ? 9 : 6);
    const pulse = 0.5 + 0.5 * Math.sin(bonusFlashTime);
    headerArtMat.emissiveIntensity = 0.45 + pulse * 0.9;
    bonusHeaderLight.color.setHex(bonusMode === "BIG" ? 0xffbb22 : 0x38bdf8);
    bonusHeaderLight.intensity = 0.8 + pulse * 1.4;
  }

  updateCamera();
  renderer.render(scene, camera);
}

// =========================================================
// 11. 모달 & 좌측 메뉴 이벤트
// =========================================================
function openNotebookModal() {
  const sumBonus = bbCount + rbCount;
  const currentSumStr = sumBonus > 0 ? `1 / ${(totalGames / sumBonus).toFixed(1)}` : "데이터 부족 (0회)";

  let rows = "";
  SETTINGS.forEach(s => {
    rows += `<tr><td>설정 ${s.level}</td><td>${s.bigRate}</td><td>${s.regRate}</td><td>${s.sumRate}</td><td>${s.payoutPct}</td></tr>`;
  });

  noteContent.innerHTML = `
    <p>이 다이의 설정은 <b>설정 1 ~ 6 중 무작위 배정</b>입니다.<br>
    현재 총 <b>${totalGames}G</b> 소화 · BB <b>${bbCount}</b>회 · RB <b>${rbCount}</b>회 (합산: <b>${currentSumStr}</b>)</p>
    <table>
      <thead><tr><th>구분</th><th>BIG</th><th>REG</th><th>합산</th><th>환수율</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
  noteModal.classList.remove("hidden");
}

function openExchangeModal() {
  const uncollected = credit + trayMedals;
  const totalMedals = bankedMedals;
  const yenValue = totalMedals * 20;
  const profit = (walletCash + cardYen + yenValue) - 20000;
  const profitText = profit >= 0 ? `+${profit.toLocaleString()}円 흑자!` : `${profit.toLocaleString()}円 손실`;

  closeExBtn.style.display = "";

  exchangeBody.innerHTML = `
    <p><b>[매장 정산 체크리스트]</b></p>
    <p>• 적립된 보유 메달(정산기): <b>${totalMedals}매</b> (예상 교환가: <b>${yenValue.toLocaleString()}円</b>)<br>
- 미회수 메달: <b>${uncollected}매</b><br>
- 총 현금 투입액: <b>${totalSpentYen.toLocaleString()}円</b> / 손익: <b style="color:${profit >= 0 ? '#4ade80' : '#f87171'}">${profitText}</b></p>
    <div id="setting-reveal-box" style="background:#1b2030; border:1px dashed #64748b; border-radius:8px; padding:10px; margin-top:10px; text-align:center; color:#94a3b8;">
      🔒 오늘 다이의 실제 설정은<br>
      <b>정산을 종료하고 새 게임을 시작할 때</b> 공개됩니다.
    </div>
    <button id="finish-day-btn" class="action-primary">정산 종료 및 설정 확인</button>
  `;

  document.getElementById("finish-day-btn").addEventListener("click", () => {
    // 설정 공개 후에는 창을 닫고 다시 플레이할 수 없도록 닫기 버튼 숨김
    closeExBtn.style.display = "none";

    const revealBox = document.getElementById("setting-reveal-box");
    revealBox.style.border = "1px solid #eab308";
    revealBox.style.color = "#e2e8f0";
    revealBox.innerHTML = `
      오늘 플레이한 다이의 숨겨진 실제 설정:<br>
      <strong style="font-size:18px; color:#facc15;">★ 설정 ${hiddenSetting.level}번 (합산 ${hiddenSetting.sumRate} / 환수율 ${hiddenSetting.payoutPct}) ★</strong>
    `;

    const btn = document.getElementById("finish-day-btn");
    btn.textContent = "새 게임 시작";
    btn.onclick = () => {
      localStorage.removeItem("slot_hidden_setting");
      localStorage.removeItem("slot_game_state");
      location.reload();
    };
  }, { once: true });

  exchangeModal.classList.remove("hidden");
}

const quickControls = document.getElementById("quick-controls");
let uiMode = Number(localStorage.getItem("slot_ui_mode") || 0);
if (![0, 1, 2].includes(uiMode)) uiMode = 0;

function applyUiMode(mode) {
  if (mode === 0) {
    // 1. 전부 켜기 (HUD + 하단 간편 UI)
    hudLeft.classList.remove("ui-hidden");
    if (quickControls) quickControls.style.display = "";
    uiToggleBtn.textContent = "UI: 전체 ON";
  } else if (mode === 1) {
    // 2. 좌측 HUD만 끄기 (하단 간편 UI 유지)
    hudLeft.classList.add("ui-hidden");
    if (quickControls) quickControls.style.display = "";
    uiToggleBtn.textContent = "UI: 하단만";
  } else {
    // 3. 하단 UI까지 전부 끄기
    hudLeft.classList.add("ui-hidden");
    if (quickControls) quickControls.style.display = "none";
    uiToggleBtn.textContent = "UI: 전체 OFF";
  }
}

applyUiMode(uiMode);

uiToggleBtn.addEventListener("click", () => {
  uiMode = (uiMode + 1) % 3;
  localStorage.setItem("slot_ui_mode", uiMode);
  applyUiMode(uiMode);
});

closeNoteBtn.addEventListener("click", () => noteModal.classList.add("hidden"));
closeExBtn.addEventListener("click", () => exchangeModal.classList.add("hidden"));
noteModal.addEventListener("click", (e) => {
  if (e.target === noteModal) noteModal.classList.add("hidden");
});

exchangeModal.addEventListener("click", (e) => {
  if (e.target === exchangeModal && closeExBtn.style.display !== "none") {
    exchangeModal.classList.add("hidden");
  }
});
exchangeBtn.addEventListener("click", openExchangeModal);

if (manualBtn && manualModal && closeManualBtn) {
  manualBtn.addEventListener("click", () => {
    manualModal.classList.remove("hidden");
  });

  closeManualBtn.addEventListener("click", () => {
    manualModal.classList.add("hidden");
  });

  manualModal.addEventListener("click", (e) => {
    if (e.target === manualModal) {
      manualModal.classList.add("hidden");
    }
  });
}

camBtn.addEventListener("click", () => {
  camIdx = (camIdx + 1) % CAM_PRESETS.length;
  dragYaw = 0; dragPitch = 0; zoomOffset = 0;
  camBtn.textContent = CAM_PRESETS[camIdx].name;
});

// 저장된 환경 설정 불러오기
const savedGuide = localStorage.getItem("slot_guide");
if (savedGuide !== null) {
  guideEnabled = savedGuide === "true";
  guideBtn.textContent = guideEnabled ? "초보자 가이드: ON" : "초보자 가이드: OFF";
  guideBtn.classList.toggle("active", guideEnabled);
  guideBar.style.display = guideEnabled ? "block" : "none";
}

const savedSound = localStorage.getItem("slot_sound");
if (savedSound !== null) {
  const isSoundOn = savedSound === "true";
  sound.setEnabled(isSoundOn);
  soundBtn.textContent = isSoundOn ? "소리: ON" : "소리: OFF";
}

guideBtn.addEventListener("click", () => {
  guideEnabled = !guideEnabled;
  localStorage.setItem("slot_guide", guideEnabled);
  guideBtn.textContent = guideEnabled ? "초보자 가이드: ON" : "초보자 가이드: OFF";
  guideBtn.classList.toggle("active", guideEnabled);
  guideBar.style.display = guideEnabled ? "block" : "none";
});

soundBtn.addEventListener("click", () => {
  sound.setEnabled(!sound.enabled);
  localStorage.setItem("slot_sound", sound.enabled);
  soundBtn.textContent = sound.enabled ? "소리: ON" : "소리: OFF";
  if (sound.enabled && bonusMode) sound.startBonusBGM(bonusMode);
});

const brightnessSlider = document.getElementById("brightness-slider");
const brightnessVal    = document.getElementById("brightness-val");
const MIN_EXPOSURE     = 0.35;
const MAX_EXPOSURE     = 1.18;

function applyBrightness(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct)));
  brightnessSlider.value = clamped;
  brightnessVal.textContent = `${clamped}%`;
  renderer.toneMappingExposure = MIN_EXPOSURE + (MAX_EXPOSURE - MIN_EXPOSURE) * (clamped / 100);
}

if (brightnessSlider && brightnessVal) {
  const savedBrightness = localStorage.getItem("slot_brightness");
  applyBrightness(savedBrightness !== null ? savedBrightness : 100);

  brightnessSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    localStorage.setItem("slot_brightness", pct);
    applyBrightness(pct);
  });
}

const volumeSlider = document.getElementById("volume-slider");
const volumeVal    = document.getElementById("volume-val");
const MAX_MASTER_VOLUME = 0.1;

function applyVolume(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct)));
  volumeSlider.value = clamped;
  volumeVal.textContent = `${clamped}%`;
  sound.setVolume(clamped / 100);
}

if (volumeSlider && volumeVal) {
  const savedVolume = localStorage.getItem("slot_volume");
  applyVolume(savedVolume !== null ? savedVolume : 100);

  volumeSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    localStorage.setItem("slot_volume", pct);
    applyVolume(pct);
  });
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================
// 12. 하단 원터치 간편 조작 바 이벤트
// =========================================================
const quickBet1Btn     = document.getElementById("quick-bet-1");
const quickBetStartBtn = document.getElementById("quick-bet-start");
const quickStopBtn     = document.getElementById("quick-stop");
const quickCoinBtn     = document.getElementById("quick-coin");
const quickBillBtn     = document.getElementById("quick-bill");
const quickLendBtn     = document.getElementById("quick-lend");
let quickStopActiveIdx = null;

function updateQuickButtonsUI() {
  if (!quickBetStartBtn || !quickStopBtn) return;
  const now = performance.now() / 1000;
  const anyBusy = isBusy();
  const maxAllowed = getMaxBet();

  // 1) MAX / START 버튼
  const isStartMode = !anyBusy && currentBet > 0 && (bonusMode === null || currentBet === maxAllowed);
  if (isStartMode) {
    quickBetStartBtn.textContent = "START";
    quickBetStartBtn.classList.add("ready-lever");
    quickBetStartBtn.classList.remove("disabled");
  }

  else {
    quickBetStartBtn.textContent = "MAX";
    quickBetStartBtn.classList.remove("ready-lever");
    const canMaxBet = !anyBusy && credit > 0;
    quickBetStartBtn.classList.toggle("disabled", !canMaxBet);
  }

  // 2) 1 BET 버튼
  if (quickBet1Btn) {
    const canBet1 = !anyBusy && credit > 0 && currentBet < maxAllowed;
    quickBet1Btn.classList.toggle("disabled", !canBet1);
  }

  // 3) STOP 버튼
  const spinningCount = reelState.filter(s => s === "spinning").length;
  const canStop = spinningCount > 0 && now >= stopReadyAt;
  quickStopBtn.classList.toggle("can-stop", canStop);
  quickStopBtn.classList.toggle("disabled", !canStop);
  quickStopBtn.textContent = spinningCount > 0 ? `STOP (${spinningCount})` : "STOP";

  // 4) 코인 투입 버튼 (3D 투입구와 기준 통일)
  if (quickCoinBtn) {
    const canInsert = !anyBusy && trayMedals > 0 && (currentBet < maxAllowed || credit < 50);
    quickCoinBtn.classList.toggle("disabled", !canInsert);
    quickCoinBtn.textContent = trayMedals > 0 ? `코인 투입 (${trayMedals})` : "코인 없음";
  }

  // 5) 지폐 투입 & 메달 대출 버튼
  if (quickBillBtn) {
    quickBillBtn.classList.toggle("disabled", walletCash < 1000);
  }
  if (quickLendBtn) {
    quickLendBtn.classList.toggle("disabled", cardYen < 1000);
  }
}

if (quickBet1Btn) {
  quickBet1Btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();
    const anyBusy = isBusy();
    if (anyBusy) return;

    const maxAllowed = getMaxBet();
    if (currentBet >= maxAllowed) return;
    if (credit <= 0) {
      setGuide("크레딧이 부족합니다! 코인 투입 버튼을 <b>꾹 눌러</b> 코인을 넣으세요.");
      return;
    }

    handle3DObjectDown("BET_1");
    updateQuickButtonsUI();
  });
}

if (quickBetStartBtn) {
  quickBetStartBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();
    const anyBusy = isBusy();
    if (anyBusy) return;

  const maxAllowed = getMaxBet();
    if (currentBet > 0 && (bonusMode === null || currentBet === maxAllowed)) {
      doLever();
    } else if (credit > 0) {
      maxBetAnim = 1;
      doBetMax();
    } else {
      setGuide("크레딧이 부족합니다! 코인 투입 버튼을 <b>꾹 눌러</b> 코인을 넣으세요.");
    }
    updateQuickButtonsUI();
  });
}

if (quickStopBtn) {
  quickStopBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();
    const nextIdx = reelState.findIndex(s => s === "spinning");
    if (nextIdx !== -1) {
      quickStopActiveIdx = nextIdx;
      pressStop(nextIdx);
      updateQuickButtonsUI();
    }
  });

  const endQuickStop = () => {
    if (quickStopActiveIdx !== null) {
      releaseStop(quickStopActiveIdx);
      quickStopActiveIdx = null;
      updateQuickButtonsUI();
    }
  };
  quickStopBtn.addEventListener("pointerup", endQuickStop);
  quickStopBtn.addEventListener("pointercancel", endQuickStop);
  quickStopBtn.addEventListener("pointerleave", endQuickStop);
}

if (quickCoinBtn) {
  quickCoinBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();

    // 릴이 돌고 있거나 대기 중일 때는 코인 투입 차단
    const anyBusy = isBusy();
    if (anyBusy) return;

    if (trayMedals <= 0) {
      setGuide("하접시에 메달이 없습니다. 메달 대출 버튼을 눌러 주세요.");
      return;
    }
    if (credit >= 50 && currentBet >= getMaxBet()) return;

    handle3DObjectDown("COIN_INSERT");
    updateQuickButtonsUI();
  });

  const endQuickCoin = () => {
    holdingCoinInsert = false;
  };
  quickCoinBtn.addEventListener("pointerup", endQuickCoin);
  quickCoinBtn.addEventListener("pointercancel", endQuickCoin);
  quickCoinBtn.addEventListener("pointerleave", endQuickCoin);
}

if (quickBillBtn) {
  quickBillBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();
    handle3DObjectDown("SAND_BILL");
    updateQuickButtonsUI();
  });
}

if (quickLendBtn) {
  quickLendBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.unlock();
    handle3DObjectDown("SAND_LEND");
    updateQuickButtonsUI();
  });
}

// PC 키보드 단축키 (Q/W/E: 1·2·3번 스톱 | R: MAX/START | Space: 단계별 순오시)
let spaceStopIdx = null;

function isAnyModalOpen() {
  return (
    !noteModal.classList.contains("hidden") ||
    !exchangeModal.classList.contains("hidden") ||
    (manualModal && !manualModal.classList.contains("hidden"))
  );
}

window.addEventListener("keydown", (e) => {
  if (isAnyModalOpen()) return;
  if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

  const code = e.code;
  if (!["KeyQ", "KeyW", "KeyE", "KeyR", "Space"].includes(code)) return;

  e.preventDefault();
  if (document.activeElement && document.activeElement.tagName === "BUTTON") {
    document.activeElement.blur();
  }
  if (e.repeat) return;
  sound.unlock();

  if (code === "KeyQ") {
    pressStop(0);
  } else if (code === "KeyW") {
    pressStop(1);
  } else if (code === "KeyE") {
    pressStop(2);
  } else if (code === "KeyR") {
    const anyBusy = isBusy();
    if (anyBusy) return;
    const maxAllowed = getMaxBet();
    if (currentBet >= maxAllowed) return;
    if (credit <= 0) {
      setGuide("크레딧이 부족합니다! 메달 투입구 또는 코인 투입 버튼을 눌러주세요.");
      return;
    }
    handle3DObjectDown("BET_1");
    updateQuickButtonsUI();
  }

  else if (code === "Space") {
    const nextIdx = reelState.findIndex(s => s === "spinning");
    if (nextIdx !== -1) {
      spaceStopIdx = nextIdx;
      pressStop(nextIdx);
      updateQuickButtonsUI();
      return;
    }
    if (isBusy()) return;
    const maxAllowed = getMaxBet();
    if (currentBet > 0 && (bonusMode === null || currentBet === maxAllowed)) {
      doLever();
    } else if (credit > 0) {
      maxBetAnim = 1;
      doBetMax();
    } else if (trayMedals > 0) {
      insertOneCoinFromTray();
    } else {
      setGuide("하접시에 메달이 없습니다. 메달 대출 버튼을 눌러 주세요.");
    }
    updateQuickButtonsUI();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "KeyQ" && holdingStop[0]) releaseStop(0);
  else if (e.code === "KeyW" && holdingStop[1]) releaseStop(1);
  else if (e.code === "KeyE" && holdingStop[2]) releaseStop(2);
  else if (e.code === "Space" && spaceStopIdx !== null) {
    releaseStop(spaceStopIdx);
    spaceStopIdx = null;
    updateQuickButtonsUI();
  }
});

const SAVE_KEY = "slot_game_state";
let suppressSave = false;
function saveGameState() {
  if (suppressSave) return;
  const state = {
    walletCash, totalSpentYen, cardYen, trayMedals, credit, bankedMedals,
    bbCount, rbCount, currentGames, totalGames, lastPayout,
    currentBet, activeBet, isReplayReady,
    bonusMode, bonusGained, bonusTarget,
    reelPos, isDecided, spinEvaluated, pendingWaitSpin,
    currentFlag, isSingleCherryPattern,
    pendingBonus, isLampOn, isPremiumLamp, willPlayImpact
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function loadGameState() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    suppressSave = true;
    walletCash    = s.walletCash ?? walletCash;
    totalSpentYen = s.totalSpentYen ?? totalSpentYen;
    cardYen       = s.cardYen ?? cardYen;
    trayMedals    = s.trayMedals ?? trayMedals;
    credit        = s.credit ?? credit;
    bankedMedals  = s.bankedMedals ?? bankedMedals;

    bbCount      = s.bbCount ?? bbCount;
    rbCount      = s.rbCount ?? rbCount;
    currentGames = s.currentGames ?? currentGames;
    totalGames   = s.totalGames ?? totalGames;
    lastPayout   = s.lastPayout ?? lastPayout;

    currentBet    = s.currentBet ?? currentBet;
    activeBet     = s.activeBet ?? activeBet;
    isReplayReady = s.isReplayReady ?? isReplayReady;

    bonusMode   = s.bonusMode ?? bonusMode;
    bonusGained = s.bonusGained ?? bonusGained;
    bonusTarget = s.bonusTarget ?? bonusTarget;

    currentFlag           = s.currentFlag ?? currentFlag;
    isSingleCherryPattern = s.isSingleCherryPattern ?? isSingleCherryPattern;
    pendingBonus          = s.pendingBonus ?? pendingBonus;
    isPremiumLamp         = s.isPremiumLamp ?? isPremiumLamp;
    willPlayImpact        = s.willPlayImpact ?? willPlayImpact;
    if (s.isLampOn) turnOnLamp(false);
    suppressSave = false;

    if (Array.isArray(s.reelPos) && s.reelPos.length === 3) {
      reelPos = s.reelPos;
      reelOffset = [...s.reelPos];
      for (let r = 0; r < 3; r++) {
        drumGroups[r].rotation.x = -(reelOffset[r] + 1) * STEP_RAD;
      }
    }

    // 1) 1초 웨이트 도중 새로고침한 경우 → 바로 회전 시작
    if (s.pendingWaitSpin) {
      pendingWaitSpin = false;
      spinEvaluated = false;
      startActualReelSpin();
      return;
    }

    // 2) 릴 회전 중(0~2개 정지) 새로고침한 경우 → 멈춘 릴 고정, 나머지 계속 회전
    if (s.spinEvaluated === false && Array.isArray(s.isDecided)) {
      isDecided = [...s.isDecided];
      spinEvaluated = false;

      if (isDecided.every(Boolean)) {
        // 3번째 릴을 누른 직후 정산 전에 새로고침한 경우 → 즉시 정산
        reelState = ["idle", "idle", "idle"];
        spinEvaluated = true;
        evaluateSpin();
      } else {
        for (let r = 0; r < 3; r++) {
          reelState[r] = isDecided[r] ? "idle" : "spinning";
        }
        stopReadyAt = performance.now() / 1000 + 0.2;
        stopRefreshPending = true;
        sound.startReelSpin();
        setGuide("이전 회전 이어서 진행 중! 남은 릴을 멈추세요.");
      }
    }
  } catch (e) {
    suppressSave = false;
    localStorage.removeItem(SAVE_KEY);
  }
}

loadGameState();
updateTrayCoinsVisual();
refreshAllDisplays();
updateQuickButtonsUI();
requestAnimationFrame(animate);