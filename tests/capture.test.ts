import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  audioShape,
  compareFrames,
  gridH,
  gridW,
  inspectPreview,
  luminance,
  rectangle,
  scaleEstimate,
} from '../src/CaptureMath'
import { CaptureInput, CapturePreview, MaskPhoto } from '../src/CaptureTools'
import { example } from '../src/state'
import { LocaleContext, langs, makeLocale } from '../src/locale'

test('카메라에서 낮은 조도·과노출·흔들림·부족한 윤곽을 구분', () => {
  const mono = (v: number) => new Uint8Array(400).fill(v)
  assert.equal(inspectPreview(mono(7), 20), 'dark')
  assert.equal(inspectPreview(mono(250), 20), 'bright')
  assert.equal(inspectPreview(mono(114), 20), 'detail')
  assert.equal(inspectPreview(mono(114), 20, mono(24)), 'motion')
  assert.equal(
    inspectPreview(
      mono(114).map((v, i) => (i % 2 ? v : 45)),
      20,
    ),
    'stable',
  )
  assert.deepEqual([...luminance(new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]))], [0, 255])
})
test('긴 가로 사진에서 세로 자를 사용해 가로 손상을 환산하고 작은 기준점은 거절', () => {
  const points = [
    { x: 0.02, y: 0.1 },
    { x: 0.02, y: 0.3 },
    { x: 0.25, y: 0.15 },
    { x: 0.55, y: 0.15 },
  ]
  assert.equal(scaleEstimate(points, 2, 10), 30)
  assert.equal(scaleEstimate(points.slice(0, 3), 2, 10), undefined)
  assert.equal(scaleEstimate(points, 2, 0), undefined)
  assert.equal(scaleEstimate(points, 2, 150), undefined)
  assert.equal(scaleEstimate([{ x: 0.02, y: 0.29 }, ...points.slice(1)], 2, 10), undefined)
  assert.deepEqual(rectangle({ x: 0.75, y: 0.25 }, { x: 0.25, y: 0.75 }), {
    x: 0.25,
    y: 0.25,
    w: 0.5,
    h: 0.5,
  })
})
test('녹음 상대 음량은 무음·일정한 소리·끊김을 구분하며 원본은 포함하지 않음', () => {
  const source = new Float32Array(16000)
  const empty = audioShape(source, 16000)
  assert.equal(empty.rms, null)
  assert.equal(empty.pattern, 'quiet')
  const tone = source.map((_, i) => Math.sin((i / 16000) * 880 * Math.PI) * 0.5)
  const steady = audioShape(tone, 16000)
  assert.equal(steady.duration, 1)
  assert.equal(steady.rms, -9)
  assert.equal(steady.pattern, 'steady')
  assert.equal(steady.bars.length, 48)
  assert.equal(audioShape(tone.fill(0, 3000, 8000), 16000).pattern, 'intermittent')
})
test('화면 평행 이동을 정렬하고 전체 조도 변화와 국부 변화 구분', () => {
  const n = gridW * gridH
  const first = new Uint8Array(n).map((_, i) => 60 + ((i * i + 13 * i) % 125))
  const after = first.map((_, i) => first[(i + n - 3 - gridW) % n] + 5)
  const match = compareFrames(first, after)
  assert.ok(match)
  assert.equal(match.dx, 3)
  assert.equal(match.dy, 1)
  assert.ok(!match.highlighted.includes(1))
  for (let y = 30; y <= 41; y++) for (let x = 36; x <= 55; x++) after[y * gridW + x] = 8
  const patch = compareFrames(first, after)
  assert.equal(patch?.highlighted[32 * gridW + 43], 1)
  assert.equal(patch?.highlighted[10 * gridW + 20], 0)
  assert.equal(compareFrames(first, new Uint8Array(n)), null)
  assert.equal(
    compareFrames(
      first,
      first.map((v) => v + 40),
    ),
    null,
  )
  assert.equal(
    compareFrames(
      first,
      first.map((v) => 255 - v),
    ),
    null,
  )
})
test('6개 언어에서 벽지 미리보기는 마른 표면에 열리고 물기와 긴급 사례에 숨김', () => {
  const noop = () => {}
  const e = example('wallpaper')
  for (const lang of langs) {
    const html = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'US', noop) },
        h(CaptureInput, { onPhoto: noop, onText: noop }),
        h(CapturePreview, { e, change: noop }),
        h(MaskPhoto, { src: 'sample.jpg', onChange: noop }),
      ),
    )
    assert.match(html, /capSurface/)
    assert.match(html, /video\/\*,audio\/\*/)
    if (lang !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
  }
  for (const hidden of [
    { ...e, answer: 1 },
    { ...e, diagnosis: { ...e.diagnosis!, urgent: true } },
    example('drain'),
  ]) {
    assert.equal(renderToStaticMarkup(h(CapturePreview, { e: hidden, change: noop })), '')
  }
})
