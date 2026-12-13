import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { parseEnv } from 'node:util'
import { readFileSync } from 'node:fs'
import { handleDiagnosis } from './server/diagnosis.ts'

function api(server: ViteDevServer | PreviewServer) {
  server.middlewares.use((req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next()
    const handler =
      req.url === '/api/cases'
        ? import('./server/caseReview.ts').then((m) => m.handleCases(req, res))
        : req.url === '/api/document'
          ? import('./server/documentScan.ts').then((m) => m.handleDocument(req, res))
          : req.url === '/api/work'
            ? import('./server/work.ts').then((m) => m.handleWork(req, res))
            : req.url === '/api/estimate'
              ? import('./server/estimate.ts').then((m) => m.handleEstimate(req, res))
              : req.url.split('?')[0] === '/api/places'
                ? import('./server/places.ts').then((m) => m.handlePlaces(req, res))
                : handleDiagnosis(req, res)
    handler.catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: '처리 중 오류가 발생했어요. 다시 시도해 주세요.' }))
    })
  })
}
export default defineConfig(({ mode, command }) => {
  if (command === 'serve') {
    const env = loadEnv(mode, process.cwd(), '')
    for (const key of ['OPENAI_API_KEY', 'KAKAO_REST_API_KEY', 'MAX_DAILY_CALLS']) {
      if (env[key]) process.env[key] = env[key]
    }
    if (!process.env.BANGLOG_SECRET && mode === 'development') {
      try {
        process.env.BANGLOG_SECRET =
          env.BANGLOG_SECRET || readFileSync('.local/runtime-secret', 'utf8').trim()
      } catch {
        /* optional local workspace */
      }
    }
    if (!process.env.OPENAI_API_KEY && env.BANGLOG_AI_ENV) {
      try {
        const current = parseEnv(readFileSync(env.BANGLOG_AI_ENV, 'utf8'))
        if (current.OPENAI_API_KEY) process.env.OPENAI_API_KEY = current.OPENAI_API_KEY
      } catch {
        console.warn('기존 방로그 AI 설정을 불러오지 못했습니다.')
      }
    }
  }
  return {
    server: { cors: false, fs: { deny: ['.env', '.env.*', '**/.git/**', '**/.local/**', '*.{crt,pem}'] } },
    plugins: [react(), { name: 'banglog-local-api', configureServer: api, configurePreviewServer: api }],
  }
})
