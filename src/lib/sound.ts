/** Kleiner, freundlicher Küchenwecker-Ton per Web Audio (ohne Audiodatei) */
let ctx: AudioContext | null = null

/** Muss einmal in einer Nutzeraktion aufgerufen werden (iOS) */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    /* kein Audio verfügbar */
  }
}

export function chime() {
  try {
    ctx ??= new AudioContext()
    const t0 = ctx.currentTime
    ;[880, 1108.73, 1318.51].forEach((freq, i) => {
      const osc = ctx!.createOscillator()
      const gain = ctx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const t = t0 + i * 0.18
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
      osc.connect(gain).connect(ctx!.destination)
      osc.start(t)
      osc.stop(t + 1)
    })
  } catch {
    /* egal */
  }
}

export function vibrate() {
  try {
    navigator.vibrate?.([300, 150, 300, 150, 600])
  } catch {
    /* egal */
  }
}
