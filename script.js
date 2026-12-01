/**
 * Signal Jammer
 * Interactive oscilloscope and radar frequency-tuning game.
 */

const STORAGE_BEST_KEY = 'signal_jammer_best_score_v1';
const STORAGE_MUTE_KEY = 'signal_jammer_muted_v1';

const FREQ_MIN = 20.0;
const FREQ_MAX = 120.0;
const PHASE_MIN = -180;
const PHASE_MAX = 180;
const GAIN_MIN = 40;
const GAIN_MAX = 160;

// Level progression presets from Level 1 through Level 8, with endless scaling beyond 8
const LEVEL_PRESETS = [
  {
    level: 1,
    name: 'Clear Band',
    timeLimit: 45,
    freqTol: 4.5,
    phaseTol: 36,
    gainTol: 26,
    driftFreq: 0.15,
    driftPhase: 3.5,
    driftGain: 1.2,
    interferenceAmp: 0.22,
    ghostPeaks: 0,
    lockRate: 44,
  },
  {
    level: 2,
    name: 'Sideband Drift',
    timeLimit: 42,
    freqTol: 3.8,
    phaseTol: 30,
    gainTol: 22,
    driftFreq: 0.28,
    driftPhase: 6.0,
    driftGain: 2.0,
    interferenceAmp: 0.34,
    ghostPeaks: 1,
    lockRate: 42,
  },
  {
    level: 3,
    name: 'Harmonic Clutter',
    timeLimit: 40,
    freqTol: 3.2,
    phaseTol: 25,
    gainTol: 19,
    driftFreq: 0.42,
    driftPhase: 8.5,
    driftGain: 2.8,
    interferenceAmp: 0.46,
    ghostPeaks: 1,
    lockRate: 40,
  },
  {
    level: 4,
    name: 'Cross-Modulation',
    timeLimit: 38,
    freqTol: 2.7,
    phaseTol: 21,
    gainTol: 16,
    driftFreq: 0.58,
    driftPhase: 11.5,
    driftGain: 3.6,
    interferenceAmp: 0.58,
    ghostPeaks: 2,
    lockRate: 38,
  },
  {
    level: 5,
    name: 'Sweeping Jammer',
    timeLimit: 36,
    freqTol: 2.2,
    phaseTol: 18,
    gainTol: 14,
    driftFreq: 0.75,
    driftPhase: 14.5,
    driftGain: 4.5,
    interferenceAmp: 0.7,
    ghostPeaks: 2,
    lockRate: 36,
  },
  {
    level: 6,
    name: 'Burst Static',
    timeLimit: 35,
    freqTol: 1.8,
    phaseTol: 15,
    gainTol: 12,
    driftFreq: 0.95,
    driftPhase: 18.0,
    driftGain: 5.5,
    interferenceAmp: 0.82,
    ghostPeaks: 3,
    lockRate: 35,
  },
  {
    level: 7,
    name: 'Phase Scatter',
    timeLimit: 34,
    freqTol: 1.5,
    phaseTol: 13,
    gainTol: 11,
    driftFreq: 1.15,
    driftPhase: 21.0,
    driftGain: 6.5,
    interferenceAmp: 0.94,
    ghostPeaks: 3,
    lockRate: 34,
  },
  {
    level: 8,
    name: 'Full Spectrum Storm',
    timeLimit: 32,
    freqTol: 1.25,
    phaseTol: 11,
    gainTol: 10,
    driftFreq: 1.35,
    driftPhase: 24.0,
    driftGain: 7.5,
    interferenceAmp: 1.05,
    ghostPeaks: 4,
    lockRate: 33,
  },
];

function getLevelConfig(levelNum) {
  if (levelNum <= LEVEL_PRESETS.length) {
    return LEVEL_PRESETS[levelNum - 1];
  }
  const extra = levelNum - LEVEL_PRESETS.length;
  return {
    level: levelNum,
    name: `Overdrive Sector ${levelNum}`,
    timeLimit: Math.max(26, 32 - extra),
    freqTol: Math.max(0.85, 1.25 - extra * 0.08),
    phaseTol: Math.max(7.5, 11 - extra * 0.7),
    gainTol: Math.max(7.5, 10 - extra * 0.5),
    driftFreq: Math.min(2.2, 1.35 + extra * 0.16),
    driftPhase: Math.min(36, 24 + extra * 2.2),
    driftGain: Math.min(11, 7.5 + extra * 0.7),
    interferenceAmp: Math.min(1.35, 1.05 + extra * 0.06),
    ghostPeaks: Math.min(6, 4 + Math.floor(extra / 2)),
    lockRate: 32,
  };
}

// DOM Elements
const dom = {
  hudLevel: document.getElementById('hud-level'),
  hudScore: document.getElementById('hud-score'),
  hudLock: document.getElementById('hud-lock'),
  hudTimer: document.getElementById('hud-timer'),
  hudBest: document.getElementById('hud-best'),
  scopeStatus: document.getElementById('scope-status'),
  canvasFrame: document.querySelector('.canvas-frame'),
  scopeCanvas: document.getElementById('scope-canvas'),
  meterCanvas: document.getElementById('freq-meter-canvas'),
  meterReadout: document.getElementById('meter-readout'),
  matchReadout: document.getElementById('match-readout'),
  matchFill: document.getElementById('match-fill'),
  axisFreq: document.getElementById('axis-freq'),
  axisPhase: document.getElementById('axis-phase'),
  axisGain: document.getElementById('axis-gain'),
  sliderFreq: document.getElementById('slider-freq'),
  sliderPhase: document.getElementById('slider-phase'),
  sliderGain: document.getElementById('slider-gain'),
  valFreq: document.getElementById('val-freq'),
  valPhase: document.getElementById('val-phase'),
  valGain: document.getElementById('val-gain'),
  btnLock: document.getElementById('btn-lock'),
  btnLockLabel: document.getElementById('btn-lock-label'),
  btnRestart: document.getElementById('btn-restart'),
  btnHelp: document.getElementById('btn-help'),
  btnMute: document.getElementById('btn-mute'),
  stageOverlay: document.getElementById('stage-overlay'),
  overlayKicker: document.getElementById('overlay-kicker'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayBody: document.getElementById('overlay-body'),
  overlayStats: document.getElementById('overlay-stats'),
  statBonus: document.getElementById('stat-bonus'),
  statTotal: document.getElementById('stat-total'),
  statBest: document.getElementById('stat-best'),
  btnOverlayPrimary: document.getElementById('btn-overlay-primary'),
  btnOverlaySecondary: document.getElementById('btn-overlay-secondary'),
  modalHelp: document.getElementById('modal-help'),
  btnHelpClose: document.getElementById('btn-help-close'),
  btnHelpDone: document.getElementById('btn-help-done'),
};

const scopeCtx = dom.scopeCanvas.getContext('2d');
const meterCtx = dom.meterCanvas.getContext('2d');

// Web Audio synthesizer for tuning hum, lock ticks, and level chimes
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
    this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
    this.lastLockTickAt = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.humOsc && this.ctx) {
      this.humOsc = this.ctx.createOscillator();
      this.humFilter = this.ctx.createBiquadFilter();
      this.humGain = this.ctx.createGain();

      this.humOsc.type = 'triangle';
      this.humOsc.frequency.value = 130;

      this.humFilter.type = 'lowpass';
      this.humFilter.frequency.value = 320;

      this.humGain.gain.value = 0;

      this.humOsc.connect(this.humFilter);
      this.humFilter.connect(this.humGain);
      this.humGain.connect(this.ctx.destination);
      this.humOsc.start();
    }
    return this.ctx;
  }

  setMuted(muteState) {
    this.muted = muteState;
    localStorage.setItem(STORAGE_MUTE_KEY, String(muteState));
    if (this.muted && this.humGain && this.ctx) {
      this.humGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  updateTuningHum(active, freq, alignmentPct, isLocking) {
    if (!this.ctx || !this.humGain || !this.humOsc || !this.humFilter) return;
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.humGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const basePitch = 95 + ((freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 115;
    const lockLift = isLocking ? 45 : 0;
    this.humOsc.frequency.setTargetAtTime(basePitch + lockLift, now, 0.05);
    this.humFilter.frequency.setTargetAtTime(220 + alignmentPct * 7, now, 0.05);

    const targetVol = isLocking ? 0.045 : 0.015 + (alignmentPct / 100) * 0.022;
    this.humGain.gain.setTargetAtTime(targetVol, now, 0.06);
  }

  playLockTick(progressPct) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLockTickAt < 140) return;
    this.lastLockTickAt = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540 + progressPct * 4.2, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playRejectBuzz() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(115, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playLevelClear() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const notes = [330, 247, 196];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.12;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });
  }
}

const audio = new AudioEngine();

// Game State
const state = {
  phase: 'START', // 'START' | 'PLAYING' | 'LEVEL_CLEAR' | 'GAME_OVER'
  level: 1,
  score: 0,
  bestScore: Number(localStorage.getItem(STORAGE_BEST_KEY) || 0),
  timeLeft: 45,
  lockProgress: 0,
  lockLatched: false,
  spaceHeld: false,
  buttonHeld: false,
  inTolerance: false,
  alignmentPct: 0,
  elapsed: 0,
  overlayOpenedAt: 0,
  radarAngle: 0,
  player: {
    freq: 70.0,
    phase: 0,
    gain: 100,
  },
  target: {
    baseFreq: 52.0,
    basePhase: 45,
    baseGain: 110,
    freq: 52.0,
    phase: 45,
    gain: 110,
    driftSeedA: 0.7,
    driftSeedB: 1.9,
  },
  interference: {
    ghosts: [],
    rings: [],
    nextRingAt: 0,
  },
  keys: new Set(),
};

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function wrapPhase(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180 && deg > 0) d = 180;
  return Math.round(d);
}

function shortestAngleDiff(a, b) {
  let diff = ((a - b + 180) % 360 + 360) % 360 - 180;
  return Math.abs(diff);
}

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function setupLevel(levelNum) {
  const cfg = getLevelConfig(levelNum);
  state.level = levelNum;
  state.timeLeft = cfg.timeLimit;
  state.lockProgress = 0;
  state.lockLatched = false;
  state.spaceHeld = false;
  state.buttonHeld = false;

  // Place target away from player's starting frequency so tuning is always active
  let targetFreq = randomInRange(28, 112);
  if (Math.abs(targetFreq - state.player.freq) < 16) {
    targetFreq = state.player.freq > 70 ? randomInRange(26, 48) : randomInRange(90, 114);
  }

  state.target.baseFreq = Math.round(targetFreq * 10) / 10;
  state.target.basePhase = Math.round(randomInRange(-150, 150));
  state.target.baseGain = Math.round(randomInRange(62, 142));
  state.target.freq = state.target.baseFreq;
  state.target.phase = state.target.basePhase;
  state.target.gain = state.target.baseGain;
  state.target.driftSeedA = randomInRange(0, Math.PI * 2);
  state.target.driftSeedB = randomInRange(0, Math.PI * 2);

  state.interference.ghosts = [];
  for (let i = 0; i < cfg.ghostPeaks; i++) {
    state.interference.ghosts.push({
      freq: randomInRange(24, 116),
      speed: randomInRange(-3.5, 3.5),
      strength: randomInRange(0.35, 0.72),
    });
  }
  state.interference.rings = [];
  state.interference.nextRingAt = 0.4;

  evaluateAlignment();
  syncControlInputs();
  updateHUD();
}

function startNewGame() {
  audio.ensureContext();
  state.score = 0;
  setupLevel(1);
  state.phase = 'PLAYING';
  hideOverlay();
  updateHUD();
}

function advanceNextLevel() {
  audio.ensureContext();
  setupLevel(state.level + 1);
  state.phase = 'PLAYING';
  hideOverlay();
  updateHUD();
}

function showOverlay(mode, extra = {}) {
  state.overlayOpenedAt = performance.now();
  dom.stageOverlay.hidden = false;

  if (mode === 'START') {
    dom.overlayKicker.textContent = 'Band 20.0 – 120.0 MHz';
    dom.overlayTitle.textContent = 'Lock the Hidden Carrier';
    dom.overlayBody.textContent =
      'Match your tuned wave to the target signal across moving interference and noise rings, then engage the lock before time runs out.';
    dom.overlayStats.hidden = true;
    dom.btnOverlayPrimary.textContent = 'Start Game';
    dom.btnOverlaySecondary.textContent = 'How to Play';
    dom.btnOverlaySecondary.hidden = false;
  } else if (mode === 'LEVEL_CLEAR') {
    const cfg = getLevelConfig(state.level);
    dom.overlayKicker.textContent = `Level ${state.level} Cleared · ${cfg.name}`;
    dom.overlayTitle.textContent = 'Signal Locked at 100%';
    dom.overlayBody.textContent =
      'Carrier phase and amplitude stabilized. Ready to scan the next frequency band.';
    dom.overlayStats.hidden = false;
    dom.statBonus.textContent = `+${extra.roundBonus}`;
    dom.statTotal.textContent = String(state.score);
    dom.statBest.textContent = String(state.bestScore);
    dom.btnOverlayPrimary.textContent = 'Next Level';
    dom.btnOverlaySecondary.textContent = 'Restart Run';
    dom.btnOverlaySecondary.hidden = false;
  } else if (mode === 'GAME_OVER') {
    dom.overlayKicker.textContent = `Signal Lost on Level ${state.level}`;
    dom.overlayTitle.textContent = extra.newBest ? 'New Best Score' : 'Timer Expired';
    dom.overlayBody.textContent =
      'Interference overwhelmed the receiver before the carrier lock reached 100%.';
    dom.overlayStats.hidden = false;
    dom.statBonus.textContent = `Lvl ${state.level}`;
    dom.statTotal.textContent = String(state.score);
    dom.statBest.textContent = String(state.bestScore);
    dom.btnOverlayPrimary.textContent = 'Play Again';
    dom.btnOverlaySecondary.textContent = 'How to Play';
    dom.btnOverlaySecondary.hidden = false;
  }
}

function hideOverlay() {
  dom.stageOverlay.hidden = true;
}

function syncControlInputs() {
  dom.sliderFreq.value = state.player.freq.toFixed(1);
  dom.sliderPhase.value = String(state.player.phase);
  dom.sliderGain.value = String(state.player.gain);

  dom.valFreq.textContent = `${state.player.freq.toFixed(1)} MHz`;
  dom.valPhase.textContent = `${state.player.phase > 0 ? '+' : ''}${state.player.phase}°`;
  dom.valGain.textContent = `${state.player.gain}%`;
  dom.meterReadout.textContent = `${state.player.freq.toFixed(1)} MHz`;
}

function evaluateAlignment() {
  const cfg = getLevelConfig(state.level);
  const freqErr = Math.abs(state.player.freq - state.target.freq);
  const phaseErr = shortestAngleDiff(state.player.phase, state.target.phase);
  const gainErr = Math.abs(state.player.gain - state.target.gain);

  const freqNorm = freqErr / cfg.freqTol;
  const phaseNorm = phaseErr / cfg.phaseTol;
  const gainNorm = gainErr / cfg.gainTol;

  const freqIn = freqNorm <= 1;
  const phaseIn = phaseNorm <= 1;
  const gainIn = gainNorm <= 1;

  state.inTolerance = freqIn && phaseIn && gainIn;

  const freqScore = Math.max(0, 1 - freqErr / (cfg.freqTol * 4.5));
  const phaseScore = Math.max(0, 1 - phaseErr / 180);
  const gainScore = Math.max(0, 1 - gainErr / 90);

  const rawPct = Math.round((freqScore * 0.52 + phaseScore * 0.28 + gainScore * 0.2) * 100);
  state.alignmentPct = clamp(rawPct, 0, 100);

  // Store normalized proximity [0..1] for radar lock rings
  state.ringProximity = {
    freq: clamp(1 - freqErr / (cfg.freqTol * 3.5), 0.04, 1),
    phase: clamp(1 - phaseErr / 140, 0.04, 1),
    gain: clamp(1 - gainErr / 80, 0.04, 1),
    freqIn,
    phaseIn,
    gainIn,
  };
}

function updateHUD() {
  dom.hudLevel.textContent = String(state.level);
  dom.hudScore.textContent = String(state.score);
  dom.hudBest.textContent = String(state.bestScore);

  const lockRounded = Math.round(state.lockProgress);
  dom.hudLock.textContent = `${lockRounded}%`;
  dom.hudLock.className = 'metric-value tabular-nums ' + (lockRounded >= 100 ? 'accent-emerald' : 'accent-cyan');

  dom.hudTimer.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
  if (state.timeLeft <= 7) {
    dom.hudTimer.className = 'metric-value tabular-nums accent-rose';
  } else if (state.timeLeft <= 14) {
    dom.hudTimer.className = 'metric-value tabular-nums accent-amber';
  } else {
    dom.hudTimer.className = 'metric-value tabular-nums';
  }

  dom.matchReadout.textContent = `${state.alignmentPct}%`;
  dom.matchFill.style.width = `${state.alignmentPct}%`;
  dom.matchFill.classList.toggle('is-aligned', state.inTolerance);

  const p = state.ringProximity;
  dom.axisFreq.textContent = p.freqIn ? 'Freq: Locked' : 'Freq: Off';
  dom.axisFreq.className = p.freqIn ? 'ok' : '';
  dom.axisPhase.textContent = p.phaseIn ? 'Phase: Locked' : 'Phase: Off';
  dom.axisPhase.className = p.phaseIn ? 'ok' : '';
  dom.axisGain.textContent = p.gainIn ? 'Gain: Locked' : 'Gain: Off';
  dom.axisGain.className = p.gainIn ? 'ok' : '';

  const lockingNow = (state.lockLatched || state.spaceHeld || state.buttonHeld) && state.inTolerance;

  dom.btnLock.classList.toggle('is-ready', state.inTolerance && !lockingNow);
  dom.btnLock.classList.toggle('is-locking', lockingNow);

  if (state.phase !== 'PLAYING') {
    dom.btnLockLabel.textContent = 'Lock Signal';
    dom.scopeStatus.textContent = state.phase === 'START' ? 'Ready to scan' : 'Standby';
    dom.scopeStatus.className = 'scope-status tabular-nums';
  } else if (lockingNow) {
    dom.btnLockLabel.textContent = `Locking ${lockRounded}%`;
    dom.scopeStatus.textContent = `Locking carrier · ${lockRounded}%`;
    dom.scopeStatus.className = 'scope-status tabular-nums is-aligned';
  } else if (state.inTolerance) {
    dom.btnLockLabel.textContent = 'Lock Signal';
    dom.scopeStatus.textContent = 'In tolerance · Press Space or Lock';
    dom.scopeStatus.className = 'scope-status tabular-nums is-aligned';
  } else if (state.lockLatched || state.spaceHeld || state.buttonHeld) {
    dom.btnLockLabel.textContent = 'Retune Wave';
    dom.scopeStatus.textContent = 'Out of tolerance · Adjust wave';
    dom.scopeStatus.className = 'scope-status tabular-nums is-error';
  } else {
    dom.btnLockLabel.textContent = 'Lock Signal';
    dom.scopeStatus.textContent = `Band ${getLevelConfig(state.level).name}`;
    dom.scopeStatus.className = 'scope-status tabular-nums';
  }
}

function triggerRejectFeedback() {
  audio.playRejectBuzz();
  dom.canvasFrame.classList.remove('shake');
  void dom.canvasFrame.offsetWidth;
  dom.canvasFrame.classList.add('shake');
  dom.scopeStatus.textContent = 'Alignment too low to lock';
  dom.scopeStatus.className = 'scope-status tabular-nums is-error';
}

function attemptLockEngage(fromHold) {
  if (state.phase !== 'PLAYING') return;
  audio.ensureContext();
  if (state.inTolerance) {
    state.lockLatched = true;
  } else if (!fromHold) {
    state.lockLatched = false;
    triggerRejectFeedback();
  }
}

function updateMuteButtonUI() {
  dom.btnMute.setAttribute('aria-pressed', String(audio.muted));
  dom.btnMute.textContent = audio.muted ? 'Sound Off' : 'Sound On';
}

// Resize canvases sharply for devicePixelRatio
function resizeCanvases() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const scopeRect = dom.scopeCanvas.parentElement.getBoundingClientRect();
  if (scopeRect.width > 0 && scopeRect.height > 0) {
    dom.scopeCanvas.width = Math.floor(scopeRect.width * dpr);
    dom.scopeCanvas.height = Math.floor(scopeRect.height * dpr);
  }

  const meterRect = dom.meterCanvas.getBoundingClientRect();
  if (meterRect.width > 0 && meterRect.height > 0) {
    dom.meterCanvas.width = Math.floor(meterRect.width * dpr);
    dom.meterCanvas.height = Math.floor(meterRect.height * dpr);
  }
}

// Game Loop Update
function updateSimulation(dt) {
  state.elapsed += dt;
  state.radarAngle = (state.radarAngle + dt * 1.15) % (Math.PI * 2);

  if (state.phase !== 'PLAYING') {
    audio.updateTuningHum(false, state.player.freq, state.alignmentPct, false);
    return;
  }

  const cfg = getLevelConfig(state.level);

  // Continuous keyboard tuning
  const fineFactor = state.keys.has('ShiftLeft') || state.keys.has('ShiftRight') ? 0.35 : 1.0;
  let controlsChanged = false;

  if (state.keys.has('ArrowLeft') || state.keys.has('KeyA')) {
    state.player.freq = clamp(state.player.freq - 22 * fineFactor * dt, FREQ_MIN, FREQ_MAX);
    controlsChanged = true;
  }
  if (state.keys.has('ArrowRight') || state.keys.has('KeyD')) {
    state.player.freq = clamp(state.player.freq + 22 * fineFactor * dt, FREQ_MIN, FREQ_MAX);
    controlsChanged = true;
  }
  if (state.keys.has('ArrowUp') || state.keys.has('KeyW')) {
    state.player.phase = wrapPhase(state.player.phase + 115 * fineFactor * dt);
    controlsChanged = true;
  }
  if (state.keys.has('ArrowDown') || state.keys.has('KeyS')) {
    state.player.phase = wrapPhase(state.player.phase - 115 * fineFactor * dt);
    controlsChanged = true;
  }
  if (state.keys.has('KeyQ')) {
    state.player.gain = Math.round(clamp(state.player.gain - 58 * fineFactor * dt, GAIN_MIN, GAIN_MAX));
    controlsChanged = true;
  }
  if (state.keys.has('KeyE')) {
    state.player.gain = Math.round(clamp(state.player.gain + 58 * fineFactor * dt, GAIN_MIN, GAIN_MAX));
    controlsChanged = true;
  }

  if (controlsChanged) {
    state.player.freq = Math.round(state.player.freq * 10) / 10;
    syncControlInputs();
  }

  // Target drift over time
  const t = state.elapsed;
  state.target.freq = clamp(
    state.target.baseFreq +
      Math.sin(t * 0.55 + state.target.driftSeedA) * cfg.driftFreq * 1.4 +
      Math.cos(t * 0.23 + state.target.driftSeedB) * cfg.driftFreq * 0.8,
    FREQ_MIN + 2,
    FREQ_MAX - 2
  );
  state.target.phase = wrapPhase(
    state.target.basePhase +
      Math.sin(t * 0.65 + state.target.driftSeedB) * cfg.driftPhase * 1.3
  );
  state.target.gain = clamp(
    state.target.baseGain +
      Math.sin(t * 0.48 + state.target.driftSeedA) * cfg.driftGain * 1.5,
    GAIN_MIN + 8,
    GAIN_MAX - 8
  );

  // Move interference ghost peaks
  for (const ghost of state.interference.ghosts) {
    ghost.freq += ghost.speed * dt;
    if (ghost.freq < FREQ_MIN + 3 || ghost.freq > FREQ_MAX - 3) {
      ghost.speed *= -1;
      ghost.freq = clamp(ghost.freq, FREQ_MIN + 3, FREQ_MAX - 3);
    }
  }

  // Spawn expanding noise rings on radar
  state.interference.nextRingAt -= dt;
  if (state.interference.nextRingAt <= 0) {
    state.interference.rings.push({
      xNorm: randomInRange(0.22, 0.78),
      yNorm: randomInRange(0.24, 0.76),
      radius: 4,
      maxRadius: randomInRange(70, 165),
      alpha: 0.45 + cfg.interferenceAmp * 0.2,
    });
    state.interference.nextRingAt = Math.max(0.45, 1.35 - cfg.interferenceAmp * 0.6);
  }
  for (let i = state.interference.rings.length - 1; i >= 0; i--) {
    const ring = state.interference.rings[i];
    ring.radius += dt * (65 + cfg.interferenceAmp * 40);
    if (ring.radius >= ring.maxRadius) {
      state.interference.rings.splice(i, 1);
    }
  }

  evaluateAlignment();

  // Locking progress logic
  const activeLock = state.lockLatched || state.spaceHeld || state.buttonHeld;
  if (activeLock && state.inTolerance) {
    const holdBoost = state.spaceHeld || state.buttonHeld ? 1.18 : 1.0;
    const precisionBoost = state.alignmentPct >= 94 ? 1.15 : 1.0;
    state.lockProgress = Math.min(100, state.lockProgress + cfg.lockRate * holdBoost * precisionBoost * dt);
    audio.playLockTick(state.lockProgress);
  } else {
    const decay = activeLock ? 15 : 10;
    state.lockProgress = Math.max(0, state.lockProgress - decay * dt);
    if (state.lockProgress === 0 && !state.spaceHeld && !state.buttonHeld) {
      state.lockLatched = false;
    }
  }

  audio.updateTuningHum(true, state.player.freq, state.alignmentPct, activeLock && state.inTolerance);

  // Check level clear
  if (state.lockProgress >= 100) {
    state.lockProgress = 100;
    state.phase = 'LEVEL_CLEAR';
    const timeBonus = Math.round(state.timeLeft * 18);
    const levelBonus = state.level * 150;
    const precisionBonus = Math.round(state.alignmentPct * 2);
    const roundBonus = levelBonus + timeBonus + precisionBonus;
    state.score += roundBonus;

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(STORAGE_BEST_KEY, String(state.bestScore));
    }

    audio.updateTuningHum(false, state.player.freq, 100, false);
    audio.playLevelClear();
    updateHUD();
    showOverlay('LEVEL_CLEAR', { roundBonus });
    return;
  }

  // Countdown timer
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0) {
    state.phase = 'GAME_OVER';
    let newBest = false;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(STORAGE_BEST_KEY, String(state.bestScore));
      newBest = true;
    }
    audio.updateTuningHum(false, state.player.freq, state.alignmentPct, false);
    audio.playGameOver();
    updateHUD();
    showOverlay('GAME_OVER', { newBest });
    return;
  }

  updateHUD();
}

// Compute waveform Y value at normalized x in [0..1]
function sampleCarrierWave(xNorm, freqMHz, phaseDeg, gainPct, timeSec) {
  // Map 20..120 MHz to 1.4..7.2 cycles across scope width for readable visual scaling
  const cycles = 1.4 + ((freqMHz - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 5.8;
  const phaseRad = (phaseDeg * Math.PI) / 180;
  const amp = gainPct / 100;
  const scroll = timeSec * 2.1;
  return (
    Math.sin(xNorm * cycles * Math.PI * 2 + phaseRad - scroll) * 0.82 +
    Math.sin(xNorm * cycles * Math.PI * 4 + phaseRad * 2 - scroll * 1.4) * 0.18
  ) * amp;
}

function sampleInterferenceWave(xNorm, ampLevel, timeSec) {
  const s1 = Math.sin(xNorm * 19.5 + timeSec * 4.8);
  const s2 = Math.sin(xNorm * 34.2 - timeSec * 6.3) * 0.6;
  const s3 = Math.cos(xNorm * 57.0 + timeSec * 9.1) * 0.35;
  const pulse = 0.7 + 0.3 * Math.sin(timeSec * 2.7 + xNorm * 5.0);
  return (s1 + s2 + s3) * 0.34 * ampLevel * pulse;
}

// Render Oscilloscope + Radar Canvas
function renderScope() {
  const w = dom.scopeCanvas.width;
  const h = dom.scopeCanvas.height;
  if (w === 0 || h === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cfg = getLevelConfig(state.level);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxRadius = Math.min(w, h) * 0.43;

  // Clear deep scope surface
  scopeCtx.fillStyle = '#05080d';
  scopeCtx.fillRect(0, 0, w, h);

  // Subtle radial backdrop glow
  const bgGrad = scopeCtx.createRadialGradient(cx, cy, 10, cx, cy, maxRadius * 1.3);
  bgGrad.addColorStop(0, 'rgba(16, 36, 56, 0.35)');
  bgGrad.addColorStop(1, 'rgba(5, 8, 13, 0)');
  scopeCtx.fillStyle = bgGrad;
  scopeCtx.fillRect(0, 0, w, h);

  // Oscilloscope Cartesian grid
  scopeCtx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  scopeCtx.lineWidth = 1 * dpr;
  const cols = 10;
  const rows = 6;
  scopeCtx.beginPath();
  for (let i = 1; i < cols; i++) {
    const gx = (w / cols) * i;
    scopeCtx.moveTo(gx, 0);
    scopeCtx.lineTo(gx, h);
  }
  for (let j = 1; j < rows; j++) {
    const gy = (h / rows) * j;
    scopeCtx.moveTo(0, gy);
    scopeCtx.lineTo(w, gy);
  }
  scopeCtx.stroke();

  // Center baseline axis
  scopeCtx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  scopeCtx.beginPath();
  scopeCtx.moveTo(0, cy);
  scopeCtx.lineTo(w, cy);
  scopeCtx.moveTo(cx, 0);
  scopeCtx.lineTo(cx, h);
  scopeCtx.stroke();

  // Radar range rings and bearing lines
  scopeCtx.strokeStyle = 'rgba(34, 211, 238, 0.1)';
  scopeCtx.lineWidth = 1 * dpr;
  for (let r = 1; r <= 4; r++) {
    scopeCtx.beginPath();
    scopeCtx.arc(cx, cy, (maxRadius / 4) * r, 0, Math.PI * 2);
    scopeCtx.stroke();
  }
  scopeCtx.beginPath();
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    scopeCtx.moveTo(cx + Math.cos(ang) * (maxRadius * 0.2), cy + Math.sin(ang) * (maxRadius * 0.2));
    scopeCtx.lineTo(cx + Math.cos(ang) * maxRadius, cy + Math.sin(ang) * maxRadius);
  }
  scopeCtx.stroke();

  // Rotating radar sweep wedge
  const sweepSpan = 0.55;
  scopeCtx.save();
  scopeCtx.beginPath();
  scopeCtx.moveTo(cx, cy);
  scopeCtx.arc(cx, cy, maxRadius, state.radarAngle - sweepSpan, state.radarAngle);
  scopeCtx.closePath();
  scopeCtx.fillStyle = 'rgba(34, 211, 238, 0.06)';
  scopeCtx.fill();

  scopeCtx.beginPath();
  scopeCtx.moveTo(cx, cy);
  scopeCtx.lineTo(
    cx + Math.cos(state.radarAngle) * maxRadius,
    cy + Math.sin(state.radarAngle) * maxRadius
  );
  scopeCtx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  scopeCtx.lineWidth = 1.5 * dpr;
  scopeCtx.stroke();
  scopeCtx.restore();

  // Expanding noise rings from interference sources
  for (const ring of state.interference.rings) {
    const progress = ring.radius / ring.maxRadius;
    const alpha = Math.max(0, (1 - progress) * ring.alpha);
    scopeCtx.beginPath();
    scopeCtx.arc(ring.xNorm * w, ring.yNorm * h, ring.radius * dpr, 0, Math.PI * 2);
    scopeCtx.strokeStyle = `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
    scopeCtx.lineWidth = 1.5 * dpr;
    scopeCtx.stroke();
  }

  // Plot waveforms
  const waveAmpPx = h * 0.23;
  const stepPx = Math.max(2, Math.floor(w / 220));

  // 1. Interference / Noise Wave (Amber)
  scopeCtx.beginPath();
  for (let px = 0; px <= w; px += stepPx) {
    const xn = px / w;
    const yVal = sampleInterferenceWave(xn, cfg.interferenceAmp, state.elapsed);
    const py = cy + yVal * waveAmpPx;
    if (px === 0) scopeCtx.moveTo(px, py);
    else scopeCtx.lineTo(px, py);
  }
  scopeCtx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  scopeCtx.lineWidth = 1.6 * dpr;
  scopeCtx.stroke();

  // 2. Target Signal Wave (Emerald dashed/ghosted trace, sharpens when closer)
  const targetJitter = Math.max(0, (1 - state.alignmentPct / 100) * cfg.interferenceAmp * 0.14);
  scopeCtx.save();
  scopeCtx.beginPath();
  for (let px = 0; px <= w; px += stepPx) {
    const xn = px / w;
    const carrier = sampleCarrierWave(
      xn,
      state.target.freq,
      state.target.phase,
      state.target.gain,
      state.elapsed
    );
    const noiseBleed = sampleInterferenceWave(xn, targetJitter, state.elapsed * 1.3);
    const py = cy + (carrier + noiseBleed) * waveAmpPx;
    if (px === 0) scopeCtx.moveTo(px, py);
    else scopeCtx.lineTo(px, py);
  }
  scopeCtx.setLineDash([7 * dpr, 5 * dpr]);
  scopeCtx.strokeStyle = state.inTolerance
    ? 'rgba(16, 185, 129, 0.92)'
    : 'rgba(16, 185, 129, 0.58)';
  scopeCtx.lineWidth = 2.1 * dpr;
  scopeCtx.stroke();
  scopeCtx.restore();

  // 3. Player Tuned Wave (Cyan, glows emerald-cyan when in tolerance)
  scopeCtx.save();
  scopeCtx.beginPath();
  for (let px = 0; px <= w; px += stepPx) {
    const xn = px / w;
    const carrier = sampleCarrierWave(
      xn,
      state.player.freq,
      state.player.phase,
      state.player.gain,
      state.elapsed
    );
    const py = cy + carrier * waveAmpPx;
    if (px === 0) scopeCtx.moveTo(px, py);
    else scopeCtx.lineTo(px, py);
  }
  scopeCtx.strokeStyle = state.inTolerance ? '#34d399' : '#22d3ee';
  scopeCtx.lineWidth = 2.5 * dpr;
  scopeCtx.shadowColor = state.inTolerance ? 'rgba(16, 185, 129, 0.65)' : 'rgba(34, 211, 238, 0.5)';
  scopeCtx.shadowBlur = (state.inTolerance ? 10 : 6) * dpr;
  scopeCtx.stroke();
  scopeCtx.restore();

  // Radial Signal Lock Rings (concentric arcs in center)
  const p = state.ringProximity;
  const rings = [
    { radius: maxRadius * 0.64, ratio: p.freq, locked: p.freqIn, label: 'F' },
    { radius: maxRadius * 0.49, ratio: p.phase, locked: p.phaseIn, label: 'P' },
    { radius: maxRadius * 0.34, ratio: p.gain, locked: p.gainIn, label: 'G' },
  ];

  const startAngle = -Math.PI / 2;
  rings.forEach((ring) => {
    // Track ring
    scopeCtx.beginPath();
    scopeCtx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
    scopeCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    scopeCtx.lineWidth = 3 * dpr;
    scopeCtx.stroke();

    // Progress arc
    scopeCtx.beginPath();
    scopeCtx.arc(cx, cy, ring.radius, startAngle, startAngle + Math.PI * 2 * ring.ratio);
    scopeCtx.strokeStyle = ring.locked ? '#10b981' : '#22d3ee';
    scopeCtx.lineWidth = 3.5 * dpr;
    scopeCtx.stroke();
  });

  // Inner lock capture progress ring
  if (state.lockProgress > 0) {
    const lockRadius = maxRadius * 0.2;
    scopeCtx.beginPath();
    scopeCtx.arc(
      cx,
      cy,
      lockRadius,
      startAngle,
      startAngle + Math.PI * 2 * (state.lockProgress / 100)
    );
    scopeCtx.strokeStyle = '#10b981';
    scopeCtx.lineWidth = 4.5 * dpr;
    scopeCtx.stroke();
  }

  // Center target reticle dot / percentage
  scopeCtx.fillStyle = state.inTolerance ? '#10b981' : '#22d3ee';
  scopeCtx.font = `600 ${Math.round(11 * dpr)}px "JetBrains Mono", monospace`;
  scopeCtx.textAlign = 'center';
  scopeCtx.textBaseline = 'middle';
  const centerLabel =
    state.lockProgress > 1 ? `${Math.round(state.lockProgress)}%` : `${state.alignmentPct}%`;
  scopeCtx.fillText(centerLabel, cx, cy);
}

// Render Frequency Spectrum Meter Bar
function renderFrequencyMeter() {
  const w = dom.meterCanvas.width;
  const h = dom.meterCanvas.height;
  if (w === 0 || h === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cfg = getLevelConfig(state.level);

  meterCtx.fillStyle = '#05080d';
  meterCtx.fillRect(0, 0, w, h);

  const freqToX = (f) => ((f - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * w;

  // Tolerance window band around player's current frequency needle
  const tolLeft = freqToX(state.player.freq - cfg.freqTol);
  const tolRight = freqToX(state.player.freq + cfg.freqTol);
  meterCtx.fillStyle = state.ringProximity.freqIn
    ? 'rgba(16, 185, 129, 0.16)'
    : 'rgba(34, 211, 238, 0.11)';
  meterCtx.fillRect(tolLeft, 0, Math.max(2, tolRight - tolLeft), h);

  // Frequency spectrum curve (target peak + ghost peaks + live noise floor)
  meterCtx.beginPath();
  const baseLine = h - 14 * dpr;
  meterCtx.moveTo(0, baseLine);

  const bins = 140;
  for (let i = 0; i <= bins; i++) {
    const f = FREQ_MIN + (i / bins) * (FREQ_MAX - FREQ_MIN);
    const x = (i / bins) * w;

    // Target signal peak (pulsing slightly so player scans for it)
    const distTarget = (f - state.target.freq) / 2.2;
    const targetPeak = Math.exp(-distTarget * distTarget) * (0.78 + 0.16 * Math.sin(state.elapsed * 4));

    // Ghost harmonic peaks from interference
    let ghostPeak = 0;
    for (const ghost of state.interference.ghosts) {
      const dg = (f - ghost.freq) / 2.6;
      ghostPeak += Math.exp(-dg * dg) * ghost.strength * 0.72;
    }

    // Ambient noise floor
    const noise =
      (Math.sin(f * 1.9 + state.elapsed * 9) * 0.5 +
        Math.cos(f * 3.7 - state.elapsed * 13) * 0.5) *
        0.08 *
        (0.5 + cfg.interferenceAmp) +
      0.08;

    const totalHeight = clamp(targetPeak + ghostPeak + noise, 0.04, 1.0) * (h - 20 * dpr);
    meterCtx.lineTo(x, baseLine - totalHeight);
  }
  meterCtx.lineTo(w, baseLine);
  meterCtx.strokeStyle = 'rgba(16, 185, 129, 0.78)';
  meterCtx.lineWidth = 1.5 * dpr;
  meterCtx.stroke();

  // MHz scale ticks along bottom
  meterCtx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  meterCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  meterCtx.font = `500 ${Math.round(9 * dpr)}px "JetBrains Mono", monospace`;
  meterCtx.textAlign = 'center';
  meterCtx.textBaseline = 'bottom';

  for (let f = 20; f <= 120; f += 10) {
    const tx = freqToX(f);
    meterCtx.beginPath();
    meterCtx.moveTo(tx, baseLine);
    meterCtx.lineTo(tx, baseLine + 4 * dpr);
    meterCtx.stroke();
    if (f > 20 && f < 120) {
      meterCtx.fillText(String(f), tx, h - 1 * dpr);
    }
  }

  // Player tuned needle
  const playerX = freqToX(state.player.freq);
  meterCtx.beginPath();
  meterCtx.moveTo(playerX, 2 * dpr);
  meterCtx.lineTo(playerX, baseLine + 2 * dpr);
  meterCtx.strokeStyle = state.ringProximity.freqIn ? '#10b981' : '#22d3ee';
  meterCtx.lineWidth = 2.2 * dpr;
  meterCtx.stroke();
}

// Event Listeners
dom.sliderFreq.addEventListener('input', (e) => {
  audio.ensureContext();
  state.player.freq = parseFloat(e.target.value);
  syncControlInputs();
});

dom.sliderPhase.addEventListener('input', (e) => {
  audio.ensureContext();
  state.player.phase = parseInt(e.target.value, 10);
  syncControlInputs();
});

dom.sliderGain.addEventListener('input', (e) => {
  audio.ensureContext();
  state.player.gain = parseInt(e.target.value, 10);
  syncControlInputs();
});

// Fine step buttons
document.querySelectorAll('.step-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.ensureContext();
    const target = btn.dataset.target;
    const delta = parseFloat(btn.dataset.delta);
    if (target === 'freq') {
      state.player.freq = Math.round(clamp(state.player.freq + delta, FREQ_MIN, FREQ_MAX) * 10) / 10;
    } else if (target === 'phase') {
      state.player.phase = wrapPhase(state.player.phase + delta);
    } else if (target === 'gain') {
      state.player.gain = Math.round(clamp(state.player.gain + delta, GAIN_MIN, GAIN_MAX));
    }
    syncControlInputs();
  });
});

// Lock Signal button (supports both tap-to-engage and press-and-hold)
dom.btnLock.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  state.buttonHeld = true;
  attemptLockEngage(false);
});
window.addEventListener('pointerup', () => {
  state.buttonHeld = false;
});
window.addEventListener('pointercancel', () => {
  state.buttonHeld = false;
});
dom.btnLock.addEventListener('click', () => {
  if (state.phase === 'PLAYING' && !state.lockLatched && !state.inTolerance) {
    // Feedback already handled on pointerdown; keep keyboard-triggered click working
    if (document.activeElement === dom.btnLock) {
      attemptLockEngage(false);
    }
  }
});

// Restart button
dom.btnRestart.addEventListener('click', () => {
  startNewGame();
});

// Overlay action buttons
dom.btnOverlayPrimary.addEventListener('click', () => {
  if (state.phase === 'LEVEL_CLEAR') {
    advanceNextLevel();
  } else {
    startNewGame();
  }
});

dom.btnOverlaySecondary.addEventListener('click', () => {
  if (state.phase === 'LEVEL_CLEAR') {
    startNewGame();
  } else {
    openHelpModal();
  }
});

// Mute toggle
dom.btnMute.addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  if (!audio.muted) {
    audio.ensureContext();
  }
  updateMuteButtonUI();
});

// How to Play modal
function openHelpModal() {
  dom.modalHelp.hidden = false;
  dom.btnHelpDone.focus();
}

function closeHelpModal() {
  dom.modalHelp.hidden = true;
  dom.btnHelp.focus();
}

dom.btnHelp.addEventListener('click', openHelpModal);
dom.btnHelpClose.addEventListener('click', closeHelpModal);
dom.btnHelpDone.addEventListener('click', closeHelpModal);
dom.modalHelp.addEventListener('click', (e) => {
  if (e.target === dom.modalHelp) closeHelpModal();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dom.modalHelp.hidden) {
    closeHelpModal();
    return;
  }

  if (!dom.modalHelp.hidden) return;

  if (e.code === 'KeyM') {
    audio.setMuted(!audio.muted);
    if (!audio.muted) audio.ensureContext();
    updateMuteButtonUI();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (state.phase === 'START' || state.phase === 'GAME_OVER') {
      startNewGame();
      return;
    }
    if (state.phase === 'LEVEL_CLEAR') {
      if (performance.now() - state.overlayOpenedAt > 420) {
        advanceNextLevel();
      }
      return;
    }
    if (!state.spaceHeld) {
      state.spaceHeld = true;
      attemptLockEngage(false);
    }
    return;
  }

  if (e.code === 'Enter' && state.phase !== 'PLAYING') {
    if (state.phase === 'LEVEL_CLEAR') {
      advanceNextLevel();
    } else {
      startNewGame();
    }
    return;
  }

  if (
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) &&
    document.activeElement?.tagName !== 'INPUT'
  ) {
    e.preventDefault();
  }

  if (state.phase === 'PLAYING') {
    audio.ensureContext();
  }
  state.keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    state.spaceHeld = false;
  }
  state.keys.delete(e.code);
});

window.addEventListener('resize', resizeCanvases);

// Main animation frame loop
let lastFrameTime = performance.now();
function frameLoop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  updateSimulation(dt);
  renderScope();
  renderFrequencyMeter();

  requestAnimationFrame(frameLoop);
}

// Initialize game
updateMuteButtonUI();
setupLevel(1);
showOverlay('START');
resizeCanvases();
requestAnimationFrame(frameLoop);
