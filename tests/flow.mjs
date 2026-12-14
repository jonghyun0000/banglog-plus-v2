import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { preview } from 'vite'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const photos = ['home', 'wallpaper', 'drain', 'electric', 'floor', 'heating', 'leak', 'moisture', 'tile']

// Never put response bodies or matched credentials in assertion messages.
function publicOnly(text, location) {
  const forbidden =
    /(?:OPENAI_API_KEY|KAKAO_REST_API_KEY|BANGLOG_AI_ENV|\bsk-(?:proj-|svcacct-)?[\w-]{20,}|\bBearer\s+[\w.-]{20,})/i
  assert.ok(!forbidden.test(text), location + '에 서버용 키 또는 비공개 설정이 포함됐습니다.')
}

async function inspectBuild(folder) {
  for (const file of await readdir(folder, { withFileTypes: true })) {
    assert.ok(
      !/^\.env(?:$|\.)|\.env$|^\.local$|^server$/i.test(file.name),
      '배포 폴더에 서버 설정 파일이 있습니다.',
    )
    assert.ok(!file.isSymbolicLink(), '배포 폴더의 심볼릭 링크는 검사하지 않습니다.')
    const path = join(folder, file.name)
    if (file.isDirectory()) await inspectBuild(path)
    else if (file.isFile()) publicOnly((await readFile(path)).toString('latin1'), file.name)
  }
}

function attribute(tag, name) {
  const value = tag.match(new RegExp('\\s' + name + '=["\']([^"\']+)["\']', 'i'))?.[1]
  assert.ok(value, name + ' 속성을 찾지 못했습니다.')
  return value
}

async function checkPng(buffer, size, maskable = false) {
  const picture = sharp(buffer)
  const meta = await picture.metadata()
  assert.equal(meta.format, 'png')
  assert.equal(meta.width, size)
  assert.equal(meta.height, size)
  const pixels = await picture.toColourspace('srgb').ensureAlpha().raw().toBuffer()
  let foreground = 0
  let radius = 0
  for (let i = 0; i < pixels.length; i += 4) {
    assert.equal(pixels[i + 3], 255, '홈 화면 아이콘은 불투명해야 합니다.')
    if (!maskable) continue
    // The solid upper-left corner is the background of the blue house icon.
    // Ignore minor antialiasing while checking the entire contrasting logo.
    const contrast = Math.hypot(
      pixels[i] - pixels[0],
      pixels[i + 1] - pixels[1],
      pixels[i + 2] - pixels[2],
    )
    if (contrast <= 40) continue
    foreground++
    const x = ((i / 4) % size) + 0.5 - size / 2
    const y = Math.floor(i / 4 / size) + 0.5 - size / 2
    radius = Math.max(radius, Math.hypot(x, y))
  }
  if (maskable) {
    assert.ok(foreground > size * size * 0.02, '마스크용 로고가 비어 있습니다.')
    assert.ok(radius <= size * 0.4, '마스크용 로고가 중앙 안전 원을 벗어났습니다.')
  }
}

test('방로그 Plus 빌드 후 로컬 HTTP 검증', async (t) => {
  await t.test('배포 폴더에 비공개 서버 설정이 없음', async () => {
    await inspectBuild(dist)
  })

  // The server and test use the same process. Block all provider fetches even
  // if a future validation regression accepts one of the invalid requests.
  const localFetch = globalThis.fetch
  const blocked = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('이 검사에서는 외부 API를 호출할 수 없습니다.')
  })
  const app = await preview({
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
  })
  t.after(async () => {
    await app.close()
  })
  const address = app.httpServer.address()
  assert.ok(address && typeof address !== 'string' && address.address === '127.0.0.1')
  const origin = 'http://127.0.0.1:' + address.port

  async function request(path, type, status = 200, payload) {
    const url = new URL(path, origin)
    assert.equal(url.origin, origin)
    const res = await localFetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      ...(payload
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        : {}),
    })
    assert.equal(res.status, status, path + ' HTTP ' + res.status)
    assert.equal(res.headers.get('content-type')?.split(';')[0], type, path)
    if (path.startsWith('/api/')) assert.match(res.headers.get('cache-control') ?? '', /no-store/)
    return Buffer.from(await res.arrayBuffer())
  }

  async function api(path, status = 200, payload) {
    const text = (await request(path, 'application/json', status, payload)).toString()
    publicOnly(text, path)
    return JSON.parse(text)
  }

  await t.test('첫 화면의 실제 HTML, 파비콘, 로고, Apple 아이콘과 앱 매니페스트 연결', async () => {
    const html = (await request('/', 'text/html')).toString()
    assert.ok(
      html === (await readFile(join(dist, 'index.html'), 'utf8')),
      '서버 응답과 dist/index.html이 다릅니다.',
    )
    assert.match(html, /<html lang="en">/)
    assert.match(html, /<title>Banglog Plus/)
    assert.match(html, /name="apple-mobile-web-app-title" content="Banglog Plus"/)
    const links = html.match(/<link\b[^>]*>/gi) ?? []
    const link = (rel) => links.find((tag) => tag.includes('rel="' + rel + '"')) ?? ''
    const favicon = attribute(link('icon'), 'href')
    const apple = link('apple-touch-icon')
    assert.equal(attribute(apple, 'sizes'), '180x180')
    for (const src of [favicon, '/logo.svg']) {
      const svg = await request(src, 'image/svg+xml')
      assert.equal((await sharp(svg).metadata()).format, 'svg')
    }
    await checkPng(await request(attribute(apple, 'href'), 'image/png'), 180)
    const manifest = JSON.parse(
      (await request(attribute(link('manifest'), 'href'), 'application/manifest+json')).toString(),
    )
    assert.equal(manifest.lang, 'en')
    assert.equal(manifest.name, 'Banglog Plus')
    assert.equal(manifest.short_name, 'Banglog+')
    assert.equal(manifest.start_url, '/')
    assert.equal(manifest.scope, '/')
    assert.equal(manifest.display, 'standalone')
    for (const lang of ['ko', 'ja', 'zh', 'es', 'vi']) {
      const path = lang === 'ko' ? '/manifest.webmanifest' : '/manifest-' + lang + '.webmanifest'
      const other = JSON.parse(
        (await request(path, 'application/manifest+json')).toString(),
      )
      assert.equal(other.lang, lang === 'zh' ? 'zh-Hans' : lang)
      assert.equal(other.name, lang === 'ko' ? '방로그 Plus' : 'Banglog Plus')
      if (lang === 'ko') assert.equal(other.short_name, '방로그+')
      for (const key of ['id', 'start_url', 'scope', 'display', 'icons'])
        assert.deepEqual(other[key], manifest[key])
    }
    for (const [size, purpose] of [
      [192, 'any'],
      [512, 'any'],
      [512, 'maskable'],
    ]) {
      const icon = manifest.icons.find(
        (item) => item.sizes === size + 'x' + size && item.purpose?.split(/\s+/).includes(purpose),
      )
      assert.ok(icon, size + 'px ' + purpose + ' 아이콘이 빠졌습니다.')
      assert.equal(icon.type, 'image/png')
      await checkPng(await request(icon.src, icon.type), size, purpose === 'maskable')
    }
  })

  await t.test('메인과 수리 사례 사진 9개가 WebP로 응답하고 정상적으로 디코딩됨', async () => {
    for (const name of photos) {
      const photo = sharp(await request('/images/' + name + '.webp', 'image/webp'))
      const meta = await photo.metadata()
      assert.equal(meta.format, 'webp')
      assert.ok(meta.width >= 300 && meta.height >= 300, name)
      await photo.resize(32, 32).raw().toBuffer()
    }
  })

  await t.test('Astra 상태에는 모델과 연결 설정 여부만 표시', async () => {
    const result = await api('/api/status')
    assert.deepEqual(Object.keys(result).sort(), ['configured', 'model'])
    assert.equal(typeof result.configured, 'boolean')
    assert.ok(result.model === 'gpt-6.3-astra')
  })

  await t.test('동의가 없는 사진·증상 분석과 유효하지 않은 지역 검색을 차단', async () => {
    const { configured } = await api('/api/status')
    const invalid = [
      ['/api/diagnose', { image: 'data:image/jpeg;base64,' }],
      ['/api/advice', { note: '욕실에 물이 고여요' }],
    ]
    for (const [path, body] of invalid) {
      // With no provider key the middleware declines all analysis before validation.
      const result = await api(path, configured ? 400 : 503, body)
      assert.deepEqual(Object.keys(result), ['error'])
      assert.ok((configured ? /동의/ : /연결 설정/).test(result.error))
    }
    const places = await api('/api/places', 400, { region: '동네명???', kind: 'drain' })
    assert.ok(/상세 주소|지역/.test(places.error))
    assert.equal(blocked.mock.callCount(), 0, '외부 통신 시도가 감지됐습니다.')
  })
})
