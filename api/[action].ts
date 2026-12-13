import { handleCases } from '../server/caseReview.js'
import { handleDocument } from '../server/documentScan.js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleDiagnosis } from '../server/diagnosis.js'
import { handlePlaces } from '../server/places.js'

import { handleWork, partner } from '../server/work.js'
import { handleEstimate } from '../server/estimate.js'
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  function fail(status: number, error: string) {
    if (!res.headersSent) res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error }))
  }
  const path = req.url?.split('?')[0]
  if (!path || !/^\/api\/(status|cases|diagnose|advice|places|estimate|document|work)$/.test(path)) {
    return fail(404, '지원하지 않는 경로예요.')
  }
  if (
    req.method === 'POST' &&
    req.headers.authorization &&
    !req.headers.origin &&
    (path === '/api/diagnose' || path === '/api/advice')
  ) {
    const key = req.headers.authorization.match(/^Bearer (bl_[a-zA-Z0-9_-]{43})$/)?.[1]
    if (!key || !(await partner(key).catch(() => false))) return fail(403, 'Invalid integration key')
  } else if (req.method === 'POST') {
    const site = req.headers['sec-fetch-site']
    if (req.headers.origin !== 'https://' + req.headers.host || (site && site !== 'same-origin')) {
      return fail(403, '방로그에서 다시 시도해 주세요.')
    }
  }
  req.url = path
  try {
    if (path === '/api/cases') await handleCases(req, res)
    else if (path === '/api/document') await handleDocument(req, res)
    else if (path === '/api/work') await handleWork(req, res)
    else if (path === '/api/estimate') await handleEstimate(req, res)
    else if (path === '/api/places') await handlePlaces(req, res)
    else await handleDiagnosis(req, res)
  } catch {
    if (!res.writableEnded) fail(500, '처리 중 오류가 발생했어요. 다시 시도해 주세요.')
  }
}
