// Continuous Calm Ambient Drone & Pad Synthesizer (Web Audio API)
// Endless, seamless, warm polyphonic pad crossfades.
// Zero single notes, zero silence, zero harshness — continuous peaceful warmth.

let audioCtx: AudioContext | null = null
let isPlaying = true // ON by default
let schedulerTimer: ReturnType<typeof setTimeout> | null = null
let masterGain: GainNode | null = null
let currentVoiceGains: GainNode[] = []
let unlockListenersAttached = false

// Lush, continuous ambient chords (warm frequencies in Hz)
const AMBIENT_PAD_CHORDS = [
  // Cmaj9: C2 (65.41), G2 (98.0), E3 (164.81), B3 (246.94), D4 (293.66)
  [65.41, 98.0, 164.81, 246.94, 293.66],
  // Am9: A1 (55.0), E2 (82.41), C3 (130.81), G3 (196.0), B3 (246.94)
  [55.0, 82.41, 130.81, 196.0, 246.94],
  // Fmaj9: F1 (43.65), C2 (65.41), A2 (110.0), E3 (164.81), G3 (196.0)
  [43.65, 65.41, 110.0, 164.81, 196.0],
  // Gsus4 / G6: G1 (49.0), D2 (73.42), B2 (123.47), E3 (164.81), A3 (220.0)
  [49.0, 73.42, 123.47, 164.81, 220.0],
]

let chordIndex = 0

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

const MASTER_VOLUME = 0.85

function initAudioGraph() {
  if (audioCtx && masterGain) return
  const ctx = getAudioContext()
  if (!ctx) return

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.setValueAtTime(-14, ctx.currentTime)
  compressor.knee.setValueAtTime(12, ctx.currentTime)
  compressor.ratio.setValueAtTime(4, ctx.currentTime)
  compressor.attack.setValueAtTime(0.01, ctx.currentTime)
  compressor.release.setValueAtTime(0.25, ctx.currentTime)

  masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
  masterGain.connect(compressor)
  compressor.connect(ctx.destination)
}

// Spawns a continuous, warm, filtered pad chord that gently crossfades
function playContinuousPadChord() {
  if (!isPlaying) return
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running') return
  if (!masterGain) initAudioGraph()
  if (!masterGain) return

  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }

  const chord = AMBIENT_PAD_CHORDS[chordIndex % AMBIENT_PAD_CHORDS.length]
  chordIndex++

  const now = ctx.currentTime
  const holdDuration = 8.0 // 8s steady hold
  const crossfadeDuration = 3.5 // 3.5s smooth crossfade into next
  const totalDuration = holdDuration + crossfadeDuration

  // Warm lowpass filter — smooths highs without burying laptop/phone speakers
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(950, now)
  filter.frequency.exponentialRampToValueAtTime(1300, now + totalDuration / 2)
  filter.frequency.exponentialRampToValueAtTime(900, now + totalDuration)

  const chordGain = ctx.createGain()
  chordGain.gain.setValueAtTime(0.0001, now)
  // Smooth 1.5s swell in
  chordGain.gain.linearRampToValueAtTime(0.65, now + 1.5)
  // Hold steady
  chordGain.gain.setValueAtTime(0.65, now + holdDuration)
  // Smooth 3.5s crossfade out
  chordGain.gain.linearRampToValueAtTime(0.0001, now + totalDuration)

  chordGain.connect(filter)
  filter.connect(masterGain)
  currentVoiceGains.push(chordGain)

  chord.forEach((freq, i) => {
    // Dual detuned oscillators for wide, rich, spatial warmth
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const voiceGain = ctx.createGain()

    // Triangle wave provides rich fundamental without harsh buzzing
    osc1.type = i === 0 ? 'sine' : 'triangle'
    osc2.type = 'sine'

    // Subtle detune (+3.5 cents and -3.5 cents) creates continuous lush chorus
    osc1.frequency.setValueAtTime(freq, now)
    osc1.detune.setValueAtTime(3.5, now)

    osc2.frequency.setValueAtTime(freq, now)
    osc2.detune.setValueAtTime(-3.5, now)

    const voiceVol = i === 0 ? 0.26 : 0.20
    voiceGain.gain.setValueAtTime(voiceVol, now)

    osc1.connect(voiceGain)
    osc2.connect(voiceGain)
    voiceGain.connect(chordGain)

    osc1.start(now)
    osc2.start(now)

    osc1.stop(now + totalDuration + 0.5)
    osc2.stop(now + totalDuration + 0.5)
  })

  // Clean up old voice gains
  setTimeout(() => {
    const idx = currentVoiceGains.indexOf(chordGain)
    if (idx > -1) currentVoiceGains.splice(idx, 1)
  }, (totalDuration + 1) * 1000)

  // Schedule the NEXT chord before the current one finishes (seamless continuous overlap)
  schedulerTimer = setTimeout(() => {
    schedulerTimer = null
    if (isPlaying) {
      playContinuousPadChord()
    }
  }, holdDuration * 1000)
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
        if (isPlaying && !schedulerTimer) {
          initAudioGraph()
          if (masterGain) {
            masterGain.gain.cancelScheduledValues(ctx.currentTime)
            masterGain.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
          }
          playContinuousPadChord()
        }
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().then(startIfReady).catch(() => {})
    } else {
      startIfReady()
    }
  }

  // Only valid user-activation gestures (scroll does NOT unlock Web Audio in Chrome)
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
      if (isPlaying && !schedulerTimer) {
        playContinuousPadChord()
      }
    }).catch(() => {})
  } else {
    if (!schedulerTimer) {
      playContinuousPadChord()
    }
  }
}

export function stopCalmMusic() {
  isPlaying = false
  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }
  if (masterGain && audioCtx) {
    const now = audioCtx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(masterGain.gain.value, now)
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5)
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
  // Default is ON per user request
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
        playContinuousPadChord()
      }
    } catch {
      // Handled by user gesture unlock
    }
  } else {
    isPlaying = false
  }
}
