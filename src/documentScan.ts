import type { Kind } from './guide'
import { newAsset, type Asset } from './House'
import { prepare } from './state'

export type ScannedAsset = {
  kind: Kind
  name: string | null
  code: string | null
  provider: string | null
  room: string | null
  purchased: string | null
  warranty: string | null
}

// Payment is a reading for human comparison, not a cryptographic proof of payment.
export type ScannedReceipt = {
  amount: number
  currency: string
  date?: string
  provider?: string
}

export function assetDraft(scan: ScannedAsset): Asset {
  return {
    ...newAsset(),
    kind: scan.kind,
    name: scan.name ?? scan.code ?? '',
    code: scan.code ?? '',
    provider: scan.provider ?? '',
    room: scan.room ?? '',
    purchased: scan.purchased ?? '',
    warranty: scan.warranty ?? '',
  }
}

export async function encodeDocument(file: File) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return prepare(file)
  if (!file.size || file.size > 3_000_000) throw Error('size')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve('data:application/pdf;base64,' + String(reader.result).split(',')[1])
    reader.onerror = reader.onabort = () => reject(Error('file'))
    reader.readAsDataURL(file)
  })
}
