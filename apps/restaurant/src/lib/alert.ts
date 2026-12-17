/**
 * Loud, repeating new-order alert (synthesised, no audio file needed).
 * Rings every 2.5 s until every new order has been accepted or rejected.
 */
let ctx: AudioContext | null = null
let timer: ReturnType<typeof setInterval> | null = null
export let muted = false
export const setMuted = (m: boolean) => { muted = m; if (m) stopAlert() }

function chime() {
  if (muted) return
  ctx ??= new AudioContext()
  const t0 = ctx.currentTime
  ;[[880, 0], [1175, 0.16], [1568, 0.32], [1175, 0.62], [1568, 0.78]].forEach(([f, d]) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain()
    o.type = 'square'; o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.15)
    o.connect(g).connect(ctx!.destination); o.start(t0 + d); o.stop(t0 + d + 0.16)
  })
}
/** One ring, e.g. for a late order (respects mute). */
export function ringOnce() { if (!muted) try { chime() } catch { /* no audio */ } }
export function startAlert() { if (timer || muted) return; chime(); timer = setInterval(chime, 2500) }
export function stopAlert() { if (timer) clearInterval(timer); timer = null }
/** Browsers need one user gesture before audio can play. */
export function unlockAudio() { ctx ??= new AudioContext(); ctx.resume() }
