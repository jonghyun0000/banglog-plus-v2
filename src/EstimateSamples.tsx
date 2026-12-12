import { getTrade } from './guide'
import { translator, useLocale, type Lang } from './locale'
import { finishLabel, localizedProduct, sampleColor, toneKeys } from './marketMaterials'
import { matchWallpapers, wallpapers } from './pricing'
import type { Entry } from './state'
import type { VisitPrep, SampleRequest } from './EstimateTypes'

type Props = { e: Entry; prep: VisitPrep; update: (patch: Partial<VisitPrep>) => void }
type Swatch = { id: string; title: string; hex: string; url?: string }
function swatches(e: Entry, country: string, lang: Lang): Swatch[] {
  const trade = getTrade(e.kind, e.answer)
  if (!['wallpaper', 'tile', 'floor'].includes(trade)) return []
  const tone = e.tone || e.diagnosis?.tone || ''
  const texture = e.texture || e.diagnosis?.texture || ''
  if (country === 'KR' && trade === 'wallpaper') {
    const first = wallpapers.filter((w) => w.id === e.selected)
    return [...first, ...matchWallpapers(tone, texture, e.hex).filter((w) => !first.includes(w))].map(
      (w) => ({ id: w.id, title: w.code + ' · ' + localizedProduct(w, lang).name, hex: w.hex, url: w.url }),
    )
  }
  return toneKeys
    .slice()
    .sort((a, b) => Number(b === tone) - Number(a === tone))
    .map((key) => ({
      id: 'tone-' + key,
      title: finishLabel(key, lang) + ' ' + sampleColor(key),
      hex: sampleColor(key),
    }))
}
export function preferredSamples(e: Entry, country: string, lang: Lang) {
  const r = e.visitPrep?.samples
  if (!r || e.visitPrep?.trade !== getTrade(e.kind, e.answer) || r.country !== country) return ''
  const chosen = swatches(e, country, lang)
    .filter((s) => r.ids.includes(s.id))
    .slice(0, 3)
  if (!chosen.length) return ''
  const t = translator(lang)
  const match = r.stage === 'arrived' ? chosen.find((s) => s.id === r.match) : null
  if (r.stage === 'arrived' && r.match === 'none')
    return t(
      '일치하는 견본이 없었습니다. 다른 견본을 제안해 주세요.',
      'No sample matched. Please suggest alternatives.',
      '一致した見本がないため別の候補をお願いします。',
      '样品均不匹配，请提供其他选择。',
      'Ninguna muestra coincidió. Sugieran alternativas.',
      'Không mẫu nào phù hợp. Xin đề xuất mẫu khác.',
    )
  if (match)
    return (
      t(
        '실물 확인한 견본',
        'Physically matched sample',
        '現物確認済み',
        '已核对实样',
        'Muestra verificada',
        'Mẫu đã đối chiếu',
      ) +
      ' · ' +
      match.title
    )
  return (
    t('희망 견본', 'Sample preferences', '希望サンプル', '意向样品', 'Muestras preferidas', 'Mẫu mong muốn') +
    ' · ' +
    chosen.map((s) => s.title).join(', ')
  )
}
function getRecord(prep: VisitPrep, country: string): SampleRequest {
  return prep.samples ?? { country, ids: [], stage: 'draft' }
}
export function toggleSample(r: SampleRequest, id: string): SampleRequest {
  if (r.stage !== 'draft') return r
  const ids = r.ids.includes(id) ? r.ids.filter((s) => s !== id) : [...r.ids, id].slice(0, 3)
  return { ...r, ids }
}
export function SampleChoice({ e, prep, update }: Props) {
  const { lang, country, t } = useLocale()
  const r = getRecord(prep, country)
  const items = swatches(e, r.country, lang)
  return (
    <div className="sampleChoice">
      <small>
        {t(
          '견본 최대 3개 · 화면 색은 참고용입니다.',
          'Up to 3 samples · Screen colors are approximate.',
          '見本は3点まで。画面の色は参考用です。',
          '最多3份，屏幕颜色仅供参考。',
          'Hasta 3 muestras. Los colores son orientativos.',
          'Tối đa 3 mẫu. Màu chỉ để tham khảo.',
        )}{' '}
        ({r.ids.length}/3)
      </small>
      {r.country !== country && (
        <small role="alert">
          {t(
            '지역 변경으로 견본 정보가 문안에서 제외됩니다.',
            'Region changed. Samples omitted from the message.',
            '地域変更のため見本は文面に含みません。',
            '地区已更改，文案不包含样品。',
            'Tras cambiar de región se omiten las muestras.',
            'Đã đổi vùng nên bỏ thông tin mẫu.',
          )}
        </small>
      )}
      <div>
        {items
          .filter((s) => r.stage === 'draft' || r.ids.includes(s.id))
          .map((s) => {
            const active = r.ids.includes(s.id)
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                disabled={r.stage !== 'draft' || (!active && r.ids.length >= 3)}
                onClick={() => update({ samples: toggleSample(r, s.id) })}
              >
                <i style={{ backgroundColor: s.hex }} />
                {s.title}
              </button>
            )
          })}
      </div>
      {items
        .filter((s) => s.url && r.ids.includes(s.id))
        .map((s) => (
          <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
            {s.title} ↗
          </a>
        ))}
      {r.country !== country && r.stage === 'draft' && (
        <button type="button" className="link blue" onClick={() => update({ samples: undefined })}>
          {t(
            '현재 지역에서 새로 선택',
            'Choose for this region',
            '現地域で選択',
            '在当前地区重新选择',
            'Elegir para esta región',
            'Chọn theo khu vực hiện tại',
          )}
        </button>
      )}
    </div>
  )
}
export function SampleTracking({ e, prep, update }: Props) {
  const { lang, country, t } = useLocale()
  const r = getRecord(prep, country)
  if (!r.ids.length) return null
  const patch = (p: Partial<SampleRequest>) => update({ samples: { ...r, ...p } })
  const stages = {
    draft: t('요청 전', 'Draft', '依頼前', '待发送', 'Borrador', 'Chưa gửi'),
    sent: t(
      '요청을 보냈어요',
      'I sent the request',
      '依頼済み',
      '我已发送请求',
      'Solicitud enviada',
      'Đã gửi yêu cầu',
    ),
    accepted: t(
      '판매처가 접수를 확인했어요',
      'Supplier confirmed',
      '販売店が受理',
      '卖家已确认',
      'Proveedor confirmó',
      'Nhà cung cấp đã xác nhận',
    ),
    shipped: t('판매처가 발송했어요', 'Supplier shipped', '発送済み', '卖家已寄出', 'Enviado', 'Đã gửi hàng'),
    arrived: t(
      '견본을 받았어요',
      'Samples received',
      '受取済み',
      '已收到样品',
      'Muestras recibidas',
      'Đã nhận mẫu',
    ),
  }
  return (
    <div className="estStack sampleProgress">
      <label>
        {t(
          '배송 상태 직접 기록',
          'Record progress manually',
          '進捗を手動で記録',
          '手动记录进度',
          'Registrar progreso manualmente',
          'Tự cập nhật trạng thái',
        )}
        <select
          value={r.stage}
          onChange={(ev) => {
            const stage = ev.target.value as SampleRequest['stage']
            patch({
              stage,
              when: new Date().toISOString(),
              match: undefined,
              ...(['shipped', 'arrived'].includes(stage) ? {} : { carrier: undefined, tracking: undefined }),
            })
          }}
        >
          {Object.entries(stages).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {['shipped', 'arrived'].includes(r.stage) && (
        <div className="quoteInputs">
          <label>
            {t('택배사', 'Carrier', '配送会社', '承运商', 'Transportista', 'Hãng giao hàng')}
            <input
              maxLength={36}
              value={r.carrier || ''}
              onChange={(ev) => patch({ carrier: ev.target.value })}
            />
          </label>
          <label>
            {t('운송장 번호', 'Tracking ID', '追跡番号', '运单号', 'Seguimiento', 'Mã vận đơn')}
            <input
              maxLength={45}
              autoComplete="off"
              value={r.tracking || ''}
              onChange={(ev) => patch({ tracking: ev.target.value.replace(/[^A-Za-z0-9 -]/g, '') })}
            />
          </label>
        </div>
      )}
      {r.stage === 'arrived' && (
        <label>
          {t(
            '실물 비교 결과',
            'Physical match',
            '現物の照合結果',
            '实物匹配结果',
            'Coincidencia física',
            'Mẫu phù hợp',
          )}
          <select value={r.match || ''} onChange={(ev) => patch({ match: ev.target.value })}>
            <option value="">—</option>
            {swatches(e, r.country, lang)
              .filter((s) => r.ids.includes(s.id))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            <option value="none">
              {t('일치 없음', 'No match', '一致なし', '不匹配', 'Ninguna', 'Không khớp')}
            </option>
          </select>
        </label>
      )}
      <small>
        {r.when && new Date(r.when).toLocaleDateString(lang) + ' · '}
        {t(
          '주문은 전송되지 않아요. 기록 저장을 눌러 이 기기에 보관하세요. 택배사와 운송장 번호는 문안에 포함되지 않아요.',
          'No order is sent. Save the report on this device. Carrier and tracking stay out of messages.',
          '自動注文はありません。記録を端末に保存してください。配送会社・追跡番号は文面に含みません。',
          '不会自动下单。请保存记录到此设备。文案不含承运商和运单号。',
          'No se envía ningún pedido. Guarda el informe en este dispositivo. El mensaje excluye transportista y seguimiento.',
          'Không tự đặt hàng. Hãy lưu hồ sơ trên máy. Nội dung không kèm hãng giao hàng và mã vận đơn.',
        )}
      </small>
    </div>
  )
}
