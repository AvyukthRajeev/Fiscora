// Cyberpunk Techno Sequencer (Web Audio API)
// 126 BPM driving 4/4 kick, rolling 16th-note saw bassline, crisp hats/snare, and dark arp lead.

let audioCtx: AudioContext | null = null
let isPlaying = true // ON by default
let schedulerTimer: ReturnType<typeof setInterval> | null = null
let masterGain: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let unlockListenersAttached = false

const MASTER_VOLUME = 0.95
const BPM = 126
const STEP_DURATION = 60 / BPM / 4 // 16th note duration in seconds
const LOOKAHEAD_SEC = 0.12

let nextStepTime = 0
let currentStep = 0

// Dark D-minor / Phrygian cyberpunk bassline (Hz) across 16 steps
const BASS_PATTERN = [
  73.42, 73.42, 146.83, 73.42, // D2, D2, D3, D2
  87.31, 73.42, 65.41, 73.42,  // F2, D2, C2, D2
  73.42, 73.42, 146.83, 73.42, // D2, D2, D3, D2
  98.0, 87.31, 77.78, 65.41,   // G2, F2, Eb2, C2
]

// Syncopated cyberpunk lead arp (Hz, 0 = rest)
const ARP_PATTERN = [
  293.66, 0, 440.0, 0,      // D4, -, A4, -
  349.23, 0, 523.25, 440.0, // F4, -, C5, A4
  293.66, 0, 587.33, 0,     // D4, -, D5, -
  392.0, 349.23, 311.13, 0, // G4, F4, Eb4, -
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

function initAudioGraph() {
  if (audioCtx && masterGain) return
  const ctx = getAudioContext()
  if (!ctx) return

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.setValueAtTime(-8, ctx.currentTime)
  compressor.knee.setValueAtTime(6, ctx.currentTime)
  compressor.ratio.setValueAtTime(6, ctx.currentTime)
  compressor.attack.setValueAtTime(0.003, ctx.currentTime)
  compressor.release.setValueAtTime(0.18, ctx.currentTime)

  masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
  masterGain.connect(compressor)
  compressor.connect(ctx.destination)
}

function triggerKick(ctx: AudioContext, time: number) {
  if (!masterGain) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(145, time)
  osc.frequency.exponentialRampToValueAtTime(44, time + 0.09)
  osc.frequency.exponentialRampToValueAtTime(34, time + 0.22)

  gain.gain.setValueAtTime(1.1, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.26)

  osc.connect(gain)
  gain.connect(masterGain)

  osc.start(time)
  osc.stop(time + 0.28)
}

function triggerHat(ctx: AudioContext, time: number, open: boolean) {
  if (!masterGain) return
  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(open ? 6500 : 8500, time)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(open ? 0.24 : 0.1, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.12 : 0.045))

  src.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  src.start(time)
  src.stop(time + (open ? 0.14 : 0.05))
}

function triggerSnare(ctx: AudioContext, time: number) {
  if (!masterGain) return
  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1800, time)
  filter.Q.setValueAtTime(1.2, time)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.32, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  src.start(time)
  src.stop(time + 0.15)
}

function triggerBass(ctx: AudioContext, time: number, freq: number, accented: boolean) {
  if (!masterGain) return
  const osc = ctx.createOscillator()
  const sub = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(freq, time)
  sub.type = 'square'
  sub.frequency.setValueAtTime(freq * 0.5, time)

  filter.type = 'lowpass'
  filter.Q.setValueAtTime(5.5, time)
  filter.frequency.setValueAtTime(accented ? 1700 : 1150, time)
  filter.frequency.exponentialRampToValueAtTime(180, time + STEP_DURATION * 0.9)

  gain.gain.setValueAtTime(accented ? 0.42 : 0.28, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_DURATION * 0.95)

  osc.connect(filter)
  sub.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  osc.start(time)
  sub.start(time)
  osc.stop(time + STEP_DURATION)
  sub.stop(time + STEP_DURATION)
}

function triggerArp(ctx: AudioContext, time: number, freq: number) {
  if (!masterGain || freq <= 0) return
  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc1.type = 'sawtooth'
  osc2.type = 'sawtooth'
  osc1.frequency.setValueAtTime(freq, time)
  osc2.frequency.setValueAtTime(freq, time)
  osc1.detune.setValueAtTime(7, time)
  osc2.detune.setValueAtTime(-7, time)

  filter.type = 'lowpass'
  filter.Q.setValueAtTime(3.5, time)
  filter.frequency.setValueAtTime(2600, time)
  filter.frequency.exponentialRampToValueAtTime(520, time + STEP_DURATION * 1.4)

  gain.gain.setValueAtTime(0.18, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_DURATION * 1.5)

  osc1.connect(filter)
  osc2.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)

  osc1.start(time)
  osc2.start(time)
  osc1.stop(time + STEP_DURATION * 1.6)
  osc2.stop(time + STEP_DURATION * 1.6)
}

function scheduleStep(ctx: AudioContext, step: number, time: number) {
  const s = step % 16

  // 4-on-the-floor techno kick
  if (s % 4 === 0) {
    triggerKick(ctx, time)
  }

  // Off-beat open hat + subtle 16th closed hats
  if (s % 4 === 2) {
    triggerHat(ctx, time, true)
  } else if (s % 2 === 1) {
    triggerHat(ctx, time, false)
  }

  // Industrial snare clap on 2 and 4
  if (s === 4 || s === 12) {
    triggerSnare(ctx, time)
  }

  // Rolling 16th-note cyberpunk bass (ducked slightly on kick beats)
  const bassFreq = BASS_PATTERN[s]
  triggerBass(ctx, time, bassFreq, s % 4 === 2)

  // Dark cyberpunk arp
  const arpFreq = ARP_PATTERN[s]
  if (arpFreq > 0) {
    triggerArp(ctx, time, arpFreq)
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
    while (nextStepTime < audioCtx.currentTime + LOOKAHEAD_SEC) {
      scheduleStep(audioCtx, currentStep, nextStepTime)
      nextStepTime += STEP_DURATION
      currentStep = (currentStep + 1) % 16
    }
  }, 25)
}

function removeUnlockListeners(unlock: () => void) {
  unlockListenersAttached = false
  window.removeEventListener('pointerdown', unlock)
  window.removeEventListener('click', unlock)
  window.removeEventListener('keydown', unlock)
  window.removeEventListener('touchstart', unlock)
}

function setupAutoplayUnlock() {
  if (typeof window === 'undefined' || unlockListenersAttached) return
  unlockListenersAttached = true

  const unlock = () => {
    const ctx = getAudioContext()
    if (!ctx) return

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

  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('click', unlock, { passive: true })
  window.addEventListener('keydown', unlock, { passive: true })
  window.addEventListener('touchstart', unlock, { passive: true })
}

export function startCalmMusic() {
  const ctx = getAudioContext()
  if (!ctx) return

  isPlaying = true
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('fiscora_music_enabled', 'true')
  }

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

// Auto-initialize ON by default
if (typeof window !== 'undefined') {
  const shouldPlay = isCalmMusicPlaying()
  if (shouldPlay) {
    isPlaying = true
    setupAutoplayUnlock()
    try {
      const ctx = getAudioContext()
      if (ctx && ctx.state === 'running') {
        initAudioGraph()
        startSequencer()
      }
    } catch {
      // Handled by user gesture unlock
    }
  } else {
    isPlaying = false
  }
}
