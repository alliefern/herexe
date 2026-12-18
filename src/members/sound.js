// Small WebAudio ticks for the filter dial and the copy button. Silent when the member turns sound off.
let ac
export function tick(on, freq, long) {
  if (!on) return
  try {
    const A = window.AudioContext || window.webkitAudioContext
    if (!A) return
    if (!ac) ac = new A()
    if (ac.state === 'suspended') ac.resume()
    const t = ac.currentTime
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = long ? 'triangle' : 'square'
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(long ? 140 : 800, t + (long ? 0.09 : 0.03))
    g.gain.setValueAtTime(long ? 0.12 : 0.045, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (long ? 0.12 : 0.045))
    o.connect(g)
    g.connect(ac.destination)
    o.start(t)
    o.stop(t + (long ? 0.13 : 0.05))
  } catch {
    /* sound is a nicety */
  }
}
