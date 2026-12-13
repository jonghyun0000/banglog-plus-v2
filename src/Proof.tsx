import { useState } from 'react'
import { Camera, Check } from 'lucide-react'
import { amount, useLocale } from './locale'
import { ScanReceipt, type ScannedReceipt } from './ScanAsset'
import { prepare } from './state'

export type Proof = {
  image?: string
  afterPhoto?: string
  receipt?: ScannedReceipt
  paired?: boolean
  actualCost?: number
  currency?: string
}
export function ProofPanel({
  value,
  update,
  currency,
  lock = false,
}: {
  value: Proof
  update: (patch: Proof) => void
  currency: string
  lock?: boolean
}) {
  const { t, lang, imageError } = useLocale()
  const [error, setError] = useState(false)
  const same = !!value.afterPhoto && value.image === value.afterPhoto
  const ready = !!value.image && !!value.afterPhoto && !same
  const receipt = value.receipt
  const matching = receipt && currency === receipt.currency && value.actualCost === receipt.amount
  return (
    <div className="proofPanel">
      <p>
        {t(
          '사진은 이 기기에서만 비교해요.',
          'Photos are compared only on this device.',
          '写真は端末内だけで比較します。',
          '仅在本机对比照片。',
          'Las fotos se comparan en este dispositivo.',
          'Chỉ so sánh ảnh trên thiết bị này.',
        )}
      </p>
      <div className="proofPair">
        {(['image', 'afterPhoto'] as const).map((key, i) => {
          const caption = i
            ? t('수리 후', 'After', '修理後', '修后', 'Después', 'Sau')
            : t('수리 전', 'Before', '修理前', '修前', 'Antes', 'Trước')
          return (
            <label key={key}>
              {value[key] ? <img src={value[key]} alt={caption} /> : <Camera size={24} />}
              <span>{caption}</span>
              <input
                type="file"
                accept="image/*"
                aria-label={caption}
                onChange={(ev) => {
                  const file = ev.target.files?.[0]
                  ev.target.value = ''
                  if (!file) return
                  setError(false)
                  void prepare(file)
                    .then((src) => update({ [key]: src, paired: false }))
                    .catch(() => setError(true))
                }}
              />
            </label>
          )
        })}
      </div>
      {error && <small role="alert">{imageError}</small>}
      {same && (
        <p role="alert">
          {t(
            '두 사진이 같아요. 다른 사진을 골라 주세요.',
            'Choose two different photos.',
            '異なる写真を選択してください。',
            '请选择两张不同的照片。',
            'Selecciona fotos distintas.',
            'Chọn hai ảnh khác nhau.',
          )}
        </p>
      )}
      {ready && (
        <label className="consent">
          <input
            type="checkbox"
            checked={!!value.paired}
            onChange={(ev) => update({ paired: ev.target.checked })}
          />
          {t(
            '같은 곳의 수리 전후를 직접 확인했어요.',
            'I compared the same area before and after.',
            '同じ場所の修理前後を確認しました。',
            '已核对同一位置的维修前后照片。',
            'Comparé la misma zona antes y después.',
            'Đã kiểm tra cùng vị trí trước và sau.',
          )}
        </label>
      )}
      <ScanReceipt
        onReceipt={(r) =>
          update({
            receipt: r,
            ...(!lock && value.actualCost == null && (!currency || currency === r.currency)
              ? { actualCost: r.amount, currency: r.currency }
              : {}),
          })
        }
      />
      {receipt && (
        <div className="receiptCompare" data-ok={!!matching} role="status">
          <b>
            {t('영수증', 'Receipt', '領収書', '收据', 'Recibo', 'Biên lai')} ·{' '}
            {amount(receipt.amount, receipt.currency, lang)}
          </b>
          {matching ? (
            <span>
              <Check size={16} />
              {t(
                '입력한 실지출과 일치',
                'Matches the entered payment',
                '入力した支払額と一致',
                '与实际支出一致',
                'Coincide con el pago',
                'Khớp số tiền đã nhập',
              )}
            </span>
          ) : (
            <span>
              {t(
                '결제 금액과 통화를 확인하세요.',
                'Check the payment and currency.',
                '金額と通貨を確認してください。',
                '请核对金额及币种。',
                'Comprueba el importe y la moneda.',
                'Kiểm tra số tiền và tiền tệ.',
              )}
            </span>
          )}
          <button type="button" className="link" onClick={() => update({ receipt: undefined })}>
            {t(
              '영수증 값 지우기',
              'Remove receipt amount',
              '領収書の金額を消す',
              '删除收据金额',
              'Quitar importe',
              'Xóa giá trị',
            )}
          </button>
        </div>
      )}
    </div>
  )
}
