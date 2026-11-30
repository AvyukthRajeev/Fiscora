// Continuous Calm Ambient Drone & Pad Synthesizer (Web Audio API)
// Endless, seamless, warm polyphonic pad crossfades.
// Zero single notes, zero silence, zero harshness — continuous peaceful warmth.

let audioCtx: AudioContext | null = null
let isPlaying = true // ON by default
let schedulerTimer: ReturnType<typeof setTimeout> | null = null
let masterGain: GainNode | null = null
let currentVoiceGains: GainNode[] = []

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

function initAudioGraph() {
  if (audioCtx && masterGain) return
  const ctx = getAudioContext()
  if (!ctx) return

  masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(0.24, ctx.currentTime)
  masterGain.connect(ctx.destination)
}

// Spawns a continuous, warm, filtered pad chord that gently crossfades
function playContinuousPadChord() {
  if (!isPlaying) return
  const ctx = getAudioContext()
  if (!ctx) return
  if (!masterGain) initAudioGraph()
  if (!masterGain) return

  const chord = AMBIENT_PAD_CHORDS[chordIndex % AMBIENT_PAD_CHORDS.length]
  chordIndex++

  const now = ctx.currentTime
  const holdDuration = 8.0 // 8s steady hold
  const crossfadeDuration = 3.5 // 3.5s smooth crossfade into next
  const totalDuration = holdDuration + crossfadeDuration

  // Lowpass filter for deep, soothing analog warmth (cuts off high-pitch harshness)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(360, now)
  filter.frequency.exponentialRampToValueAtTime(440, now + totalDuration / 2)
  filter.frequency.exponentialRampToValueAtTime(340, now + totalDuration)

  const chordGain = ctx.createGain()
  chordGain.gain.setValueAtTime(0.0001, now)
  // Gentle 3s swell in
  chordGain.gain.linearRampToValueAtTime(0.12, now + 3.0)
  // Hold steady
  chordGain.gain.setValueAtTime(0.12, now + holdDuration)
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

    // Subtle detune (+3 cents and -3 cents) creates continuous lush chorus
    osc1.frequency.setValueAtTime(freq, now)
    osc1.detune.setValueAtTime(3.5, now)

    osc2.frequency.setValueAtTime(freq, now)
    osc2.detune.setValueAtTime(-3.5, now)

    const voiceVol = i === 0 ? 0.08 : 0.045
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
    if (isPlaying) {
      playContinuousPadChord()
    }
  }, holdDuration * 1000)
}

function setupAutoplayUnlock() {
  if (typeof window === 'undefined') return

  const unlock = () => {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    if (isPlaying && !schedulerTimer) {
      initAudioGraph()
      playContinuousPadChord()
    }
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
    window.removeEventListener('scroll', unlock)
    window.removeEventListener('touchstart', unlock)
  }

  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock, { passive: true })
  window.addEventListener('scroll', unlock, { passive: true })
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
    masterGain.gain.setValueAtTime(0.24, ctx.currentTime)
  }

  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (schedulerTimer) clearTimeout(schedulerTimer)
      playContinuousPadChord()
    }).catch(() => {
      setupAutoplayUnlock()
    })
  } else {
    if (schedulerTimer) clearTimeout(schedulerTimer)
    playContinuousPadChord()
  }
}

export function stopCalmMusic() {
  isPlaying = false
  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }
  if (masterGain && audioCtx) {
    masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6)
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
