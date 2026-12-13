import { randomBytes } from 'node:crypto'
import type { Kind } from '../src/guide.js'
import { equals, mac, secret } from './store.js'

// No image, address, text or stable resident identifier is part of the proof.
// Its signed fields attest only to the class returned by the analysis service.
function signature(id: string, model: string, kind: Kind) {
  return mac(JSON.stringify(['banglog-prediction-v1', id, model, kind]))
}
export function issuePrediction(model: string, kind: Kind) {
  if (secret().length < 32 || kind === 'unknown') return undefined
  const id = randomBytes(18).toString('base64url')
  return 'p1.' + id + '.' + signature(id, model, kind)
}

type Claim = { stats: boolean; trial?: boolean; model?: string; predicted?: Kind }
export function verifiedPrediction(claim: Claim, proof?: string) {
  const { stats, trial, model, predicted } = claim
  if (!stats || trial || !model || !predicted || predicted === 'unknown' || !proof || secret().length < 32)
    return undefined
  const match = /^p1\.([a-zA-Z0-9_-]{24})\.([a-zA-Z0-9_-]{43})$/.exec(proof)
  if (!match || !equals(match[2], signature(match[1], model, predicted))) return undefined
  // Store only the opaque ID so reviewed cases can be deduplicated across both intake paths.
  return match[1]
}
