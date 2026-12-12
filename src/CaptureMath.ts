// All media primitives use local, downscaled samples. They do not diagnose damage.
export type XY = { x: number; y: number }
export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export function rectangle(a: XY, b: XY) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
}

export function scaleEstimate(points: XY[], ratio: number, knownCm: number) {
  if (
    points.length !== 4 ||
    !Number.isFinite(ratio) ||
    ratio <= 0 ||
    !Number.isFinite(knownCm) ||
    knownCm <= 0 ||
    knownCm > 300
  )
    return
  const distance = (a: XY, b: XY) => Math.hypot((a.x - b.x) * ratio, a.y - b.y)
  const reference = distance(points[0], points[1])
  const damage = distance(points[2], points[3])
  if (reference < 0.04 || damage < 0.01) return
  const value = (knownCm * damage) / reference
  if (!Number.isFinite(value) || value < 1 || value > 300) return
  return Math.round(value * 10) / 10
}

export function luminance(rgba: Uint8ClampedArray) {
  const out = new Uint8Array(rgba.length / 4)
  for (let i = 0; i < out.length; i++)
    out[i] = (rgba[i * 4] * 77 + rgba[i * 4 + 1] * 150 + rgba[i * 4 + 2] * 29) >> 8
  return out
}
export function inspectPreview(data: Uint8Array, width: number, last?: Uint8Array) {
  let total = 0,
    contrast = 0,
    edges = 0,
    motion = 0
  for (let i = 0; i < data.length; i++) {
    const v = data[i]
    total += v
    contrast += v * v
    if (last) motion += Math.abs(last[i] - v)
    if (i >= width && i < data.length - width && i % width && i % width !== width - 1)
      edges += Math.abs(4 * v - data[i - 1] - data[i + 1] - data[i - width] - data[i + width])
  }
  const mean = total / data.length
  if (mean < 38) return 'dark'
  if (mean > 232) return 'bright'
  if (motion / data.length > 20) return 'motion'
  if (contrast / data.length - mean ** 2 < 64 || edges / data.length < 3) return 'detail'
  return 'stable'
}

// RMS is relative to the file's full scale, never a calibrated sound-pressure measurement.
export function audioShape(
  data: Float32Array,
  sampleRate: number,
): {
  duration: number
  bars: number[]
  rms: number | null
  pattern: 'quiet' | 'intermittent' | 'variable' | 'steady'
} {
  const bins = 48
  const levels: number[] = []
  let peak = 0,
    total = 0
  for (let k = 0; k < bins; k++) {
    let energy = 0
    const start = Math.floor((data.length * k) / bins),
      end = Math.floor((data.length * (k + 1)) / bins)
    for (let i = start; i < end; i++) {
      peak = Math.max(Math.abs(data[i]), peak)
      energy += data[i] ** 2
    }
    total += energy
    levels.push(Math.sqrt(energy / Math.max(end - start, 1)))
  }
  const rms = Math.sqrt(total / data.length)
  const highest = Math.max(...levels)
  const quiet = peak < 0.001 || rms < 0.0001
  const contrast = highest > 0 ? levels.filter((x) => x < highest * 0.22).length / bins : 1
  return {
    duration: Math.round((data.length / sampleRate) * 10) / 10,
    bars: levels.map((v) => (highest ? v / highest : 0)),
    rms: quiet ? null : Math.round(20 * Math.log10(rms)),
    pattern: quiet ? 'quiet' : contrast > 0.18 ? 'intermittent' : highest > rms * 1.9 ? 'variable' : 'steady',
  }
}

export const gridW = 108,
  gridH = 80
// Translation-only registration. Reject flat scenes or high residuals rather than
// turning perspective changes or lighting shifts into apparent damage growth.
export function compareFrames(before: Uint8Array, after: Uint8Array) {
  const w = gridW,
    h = gridH,
    n = w * h
  if (before.length !== n || after.length !== n) return null
  const mean = (a: Uint8Array) => a.reduce((s, v) => s + v, 0) / n
  const ma = mean(before),
    mb = mean(after)
  const spread = (a: Uint8Array, m: number) => Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / n)
  const da = spread(before, ma),
    db = spread(after, mb)
  if (Math.min(da, db) < 10 || Math.abs(ma - mb) > 38 || da / db < 0.65 || da / db > 1.5) return null
  const residual = (i: number, j: number) => Math.abs((before[i] - ma) / da - (after[j] - mb) / db)
  let best = Infinity,
    dx = 0,
    dy = 0
  for (let y = -6; y <= 6; y++) {
    for (let x = -8; x <= 8; x++) {
      let diff = 0
      for (let j = 7; j < h - 7; j++)
        for (let i = 9; i < w - 9; i++) diff += Math.min(1.5, residual(i + j * w, i + x + (j + y) * w))
      const score = diff / ((w - 18) * (h - 14)) + 0.001 * (Math.abs(x) + Math.abs(y))
      if (score < best) {
        best = score
        dx = x
        dy = y
      }
    }
  }
  if (best > 0.32 || Math.abs(dx) === 8 || Math.abs(dy) === 6) return null
  const highlighted = new Uint8Array(n)
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (y + dy < 1 || y + dy >= h - 1 || x + dx < 1 || x + dx >= w - 1) continue
      const i = y * w + x
      let count = 0
      for (const offset of [-w - 1, -w, -w + 1, -1, 0, 1, w - 1, w, w + 1]) {
        if (residual(i + offset, i + offset + dy * w + dx) > Math.max(0.66, 16 / da)) count++
      }
      if (count >= 6) highlighted[i] = 1
    }
  return { dx, dy, highlighted }
}
