// Cyberpunk Electro Beat Engine (Web Audio API)
// 128 BPM punchy kick + layered clap/snare + rolling hi-hat groove + sidechained bass & synth stabs.
// Hardened for macOS Safari, iOS WebKit, Chrome, and Firefox autoplay policies.

let audioCtx: AudioContext | null = null
let isPlaying = true // ON by default
let schedulerTimer: ReturnType<typeof setInterval> | null = null
let masterGain: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let unlockListenersAttached = false

const MASTER_VOLUME = 1.0
const BPM = 128
const STEP_DURATION = 60 / BPM / 4 // 16th note in seconds
const LOOKAHEAD_SEC = 0.12

let nextStepTime = 0
let currentStep = 0

// 16-step beat & groove patterns
const KICK_STEPS = new Set([0, 4, 8, 12, 14])
const SNARE_STEPS = new Set([4, 12])
const GHOST_SNARE_STEPS = new Set([15])
const OPEN_HAT_STEPS = new Set([2, 10])
const CLOSED_HAT_STEPS = new Set([0, 1, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 15])

// Syncopated bass hits in the pockets between kicks (Hz, 0 = rest)
const BASS_PATTERN = [
  0, 0, 73.42, 73.42, // -, -, D2, D2
  0, 0, 87.31, 0,     // -, -, F2, -
  0, 0, 73.42, 65.41, // -, -, D2, C2
  0, 98.0, 0, 65.41,  // -, G2, -, C2
]

// Cyberpunk synth stab hits (Hz, 0 = rest)
const STAB_PATTERN = [
  293.66, 0, 0, 440.0,  // D4, -, -, A4
  0, 0, 349.23, 0,      // -, -, F4, -
  293.66, 0, 523.25, 0, // D4, -, C5, -
  0, 392.0, 0, 311.13,  // -, G4, -, Eb4
]

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioCtxClass) {
      audioCtx = new AudioCtxClass()
    }
  }
  return audioCtx
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 0.5)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  noiseBuffer = buffer
  return buffer
}

/** Play a 1-sample silent buffer to force macOS/iOS Safari WebKit audio hardware awake. */
function unlockSafariAudio(ctx: AudioContext) {
  try {
    const buf = ctx.createBuffer(1, 1, 22050)
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.connect(ctx.destination)
    src.start(0)
  } catch {
    // ignore
  }
}

function initAudioGraph() {
  if (audioCtx && masterGain) return
  const ctx = getAudioContext()
  if (!ctx) return

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.setValueAtTime(-10, ctx.currentTime)
  compressor.knee.setValueAtTime(6, ctx.currentTime)
  compressor.ratio.setValueAtTime(6, ctx.currentTime)
  compressor.attack.setValueAtTime(0.002, ctx.currentTime)
  compressor.release.setValueAtTime(0.15, ctx.currentTime)

  masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
  masterGain.connect(compressor)
  compressor.connect(ctx.destination)
}

function triggerKick(ctx: AudioContext, time: number, accent = 1) {
  if (!masterGain) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(175, time)
  osc.frequency.exponentialRampToValueAtTime(52, time + 0.065)
  osc.frequency.exponentialRampToValueAtTime(36, time + 0.22)

  gain.gain.setValueAtTime(1.25 * accent, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25)

  osc.connect(gain)
  gain.connect(masterGain)
  osc.start(time)
  osc.stop(time + 0.27)

  const clickOsc = ctx.createOscillator()
  const clickGain = ctx.createGain()
  clickOsc.type = 'triangle'
  clickOsc.frequency.setValueAtTime(1600, time)
  clickOsc.frequency.exponentialRampToValueAtTime(180, time + 0.025)
  clickGain.gain.setValueAtTime(0.45 * accent, time)
  clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.03)

  clickOsc.connect(clickGain)
  clickGain.connect(masterGain)
  clickOsc.start(time)
  clickOsc.stop(time + 0.035)
}

function triggerSnareClap(ctx: AudioContext, time: number, level = 1) {
  if (!masterGain) return

  const body = ctx.createOscillator()
  const bodyGain = ctx.createGain()
  body.type = 'triangle'
  body.frequency.setValueAtTime(210, time)
  body.frequency.exponentialRampToValueAtTime(110, time + 0.08)
  bodyGain.gain.setValueAtTime(0.45 * level, time)
  bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1)
  body.connect(bodyGain)
  bodyGain.connect(masterGain)
  body.start(time)
  body.stop(time + 0.11)

  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2200, time)
  filter.Q.setValueAtTime(0.9, time)

  const nGain = ctx.createGain()
  nGain.gain.setValueAtTime(0.62 * level, time)
  nGain.gain.exponentialRampToValueAtTime(0.18 * level, time + 0.03)
  nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16)

  src.connect(filter)
  filter.connect(nGain)
  nGain.connect(masterGain)
  src.start(time)
  src.stop(time + 0.18)
}

function triggerHat(ctx: AudioContext, time: number, open: boolean) {
  if (!masterGain) return
  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(open ? 6200 : 8800, time)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(open ? 0.34 : 0.16, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.14 : 0.04))

  src.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  src.start(time)
  src.stop(time + (open ? 0.16 : 0.045))
}

function triggerBass(ctx: AudioContext, time: number, freq: number) {
  if (!masterGain || freq <= 0) return
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(freq, time)

  filter.type = 'lowpass'
  filter.Q.setValueAtTime(4.5, time)
  filter.frequency.setValueAtTime(1100, time)
  filter.frequency.exponentialRampToValueAtTime(180, time + STEP_DURATION * 0.9)

  gain.gain.setValueAtTime(0.32, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_DURATION * 0.95)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  osc.start(time)
  osc.stop(time + STEP_DURATION)
}

function triggerStab(ctx: AudioContext, time: number, freq: number) {
  if (!masterGain || freq <= 0) return
  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc1.type = 'sawtooth'
  osc2.type = 'square'
  osc1.frequency.setValueAtTime(freq, time)
  osc2.frequency.setValueAtTime(freq * 1.004, time)

  filter.type = 'lowpass'
  filter.Q.setValueAtTime(3.0, time)
  filter.frequency.setValueAtTime(2400, time)
  filter.frequency.exponentialRampToValueAtTime(480, time + STEP_DURATION * 1.2)

  gain.gain.setValueAtTime(0.16, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_DURATION * 1.3)

  osc1.connect(filter)
  osc2.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  osc1.start(time)
  osc2.start(time)
  osc1.stop(time + STEP_DURATION * 1.4)
  osc2.stop(time + STEP_DURATION * 1.4)
}

function scheduleStep(ctx: AudioContext, step: number, time: number) {
  const s = step % 16

  if (KICK_STEPS.has(s)) {
    triggerKick(ctx, time, s === 14 ? 0.75 : 1.0)
  }

  if (SNARE_STEPS.has(s)) {
    triggerSnareClap(ctx, time, 1.0)
  } else if (GHOST_SNARE_STEPS.has(s)) {
    triggerSnareClap(ctx, time, 0.4)
  }

  if (OPEN_HAT_STEPS.has(s)) {
    triggerHat(ctx, time, true)
  } else if (CLOSED_HAT_STEPS.has(s)) {
    triggerHat(ctx, time, false)
  }

  const bassFreq = BASS_PATTERN[s]
  if (bassFreq > 0) {
    triggerBass(ctx, time, bassFreq)
  }

  const stabFreq = STAB_PATTERN[s]
  if (stabFreq > 0) {
    triggerStab(ctx, time, stabFreq)
  }
}

function startSequencer() {
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running' || !isPlaying) return
  if (schedulerTimer) return

  initAudioGraph()
  nextStepTime = ctx.currentTime + 0.04

  schedulerTimer = setInterval(() => {
    if (!isPlaying || !audioCtx || audioCtx.state !== 'running') return
    // Guard against tab-backgrounding drift
    if (nextStepTime < audioCtx.currentTime - 0.1) {
      nextStepTime = audioCtx.currentTime + 0.02
    }
    while (nextStepTime < audioCtx.currentTime + LOOKAHEAD_SEC) {
      scheduleStep(audioCtx, currentStep, nextStepTime)
      nextStepTime += STEP_DURATION
      currentStep = (currentStep + 1) % 16
    }
  }, 25)
}

function removeUnlockListeners(unlock: () => void) {
  unlockListenersAttached = false
  document.removeEventListener('click', unlock, true)
  document.removeEventListener('pointerup', unlock, true)
  document.removeEventListener('touchend', unlock, true)
  document.removeEventListener('keydown', unlock, true)
}

function setupAutoplayUnlock() {
  if (typeof document === 'undefined' || unlockListenersAttached) return
  unlockListenersAttached = true

  const unlock = () => {
    const ctx = getAudioContext()
    if (!ctx) return

    unlockSafariAudio(ctx)

    const startIfReady = () => {
      if (ctx.state === 'running') {
        removeUnlockListeners(unlock)
        if (isPlaying) {
          initAudioGraph()
          if (masterGain) {
            masterGain.gain.cancelScheduledValues(ctx.currentTime)
            masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
          }
          startSequencer()
        }
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().then(startIfReady).catch(() => {})
    } else {
      startIfReady()
    }
  }

  // Capture-phase user-activation events required by macOS/iOS Safari
  document.addEventListener('click', unlock, { capture: true, passive: true })
  document.addEventListener('pointerup', unlock, { capture: true, passive: true })
  document.addEventListener('touchend', unlock, { capture: true, passive: true })
  document.addEventListener('keydown', unlock, { capture: true, passive: true })
}

export function startCalmMusic() {
  isPlaying = true
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('fiscora_music_enabled', 'true')
  }

  const ctx = getAudioContext()
  if (!ctx) return

  unlockSafariAudio(ctx)
  initAudioGraph()

  if (masterGain && ctx) {
    masterGain.gain.cancelScheduledValues(ctx.currentTime)
    masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
  }

  if (ctx.state === 'suspended') {
    setupAutoplayUnlock()
    ctx.resume().then(() => {
      if (isPlaying) startSequencer()
    }).catch(() => {})
  } else {
    startSequencer()
  }
}

export function stopCalmMusic() {
  isPlaying = false
  if (schedulerTimer) {
    clearInterval(schedulerTimer)
    schedulerTimer = null
  }
  if (masterGain && audioCtx) {
    const now = audioCtx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(masterGain.gain.value, now)
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25)
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('fiscora_music_enabled', 'false')
  }
}

export function toggleCalmMusic(): boolean {
  // If browser autoplay was suspended on load and user clicks the button,
  // unlock and start playing instead of turning it OFF.
  if (isPlaying && (!audioCtx || audioCtx.state !== 'running')) {
    startCalmMusic()
    return true
  }

  if (isPlaying) {
    stopCalmMusic()
  } else {
    startCalmMusic()
  }
  return isPlaying
}

export function isCalmMusicPlaying(): boolean {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('fiscora_music_enabled')
    if (saved !== null) {
      return saved === 'true'
    }
  }
  return true
}

// Arm gesture unlock on load without creating AudioContext prematurely
if (typeof window !== 'undefined') {
  const shouldPlay = isCalmMusicPlaying()
  if (shouldPlay) {
    isPlaying = true
    setupAutoplayUnlock()
  } else {
    isPlaying = false
  }
}
