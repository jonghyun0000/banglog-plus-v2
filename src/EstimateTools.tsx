import { useState } from 'react'
import { ClipboardCheck, Copy, Layers3 } from 'lucide-react'
import { getTrade } from './guide'
import { guideFor } from './guideLocale'
import { translator, langs, names, tag, type Lang, useLocale } from './locale'
import { finishLabel } from './marketMaterials'
import { SampleChoice, SampleTracking, preferredSamples } from './EstimateSamples'
import { draft } from './draft'
import { itemName, itemsFor, quoteBasis } from './quoteCheck'
import { printable } from './RepairSheet'
import type { Entry } from './state'
import type { VisitPrep } from './EstimateTypes'
import { EstimateUpload } from './EstimateUpload'

type Props = { e: Entry; change: (patch: Partial<Entry>) => void }
function prepFor(e: Entry): VisitPrep {
  const trade = getTrade(e.kind, e.answer)
  return e.visitPrep?.trade === trade ? e.visitPrep : { trade }
}
function fields(e: Entry, lang: Lang) {
  const t = translator(lang)
  const type = getTrade(e.kind, e.answer)
  const surface = ['wallpaper', 'floor', 'tile', 'silicone'].includes(type)
  const water = ['drain', 'leak', 'moisture'].includes(type)
  return {
    part: surface
      ? t(
          '자재 품번·제품명',
          'Material code or product',
          '材料品番・製品名',
          '材料型号或产品名',
          'Referencia del material',
          'Mã hoặc tên vật liệu',
        )
      : water
        ? t(
            '설비 종류와 위치',
            'Fixture and location',
            '設備の種類・場所',
            '设施类型及位置',
            'Equipo y ubicación',
            'Loại và vị trí thiết bị',
          )
        : t(
            '제조사·모델명',
            'Make and model',
            'メーカー・型番',
            '品牌及型号',
            'Marca y modelo',
            'Hãng và kiểu máy',
          ),
    detail: surface
      ? t(
          '자재 규격과 남은 수량',
          'Dimensions and spare stock',
          '規格・予備の数量',
          '规格及余量',
          'Medidas y existencias',
          'Quy cách và lượng dự trữ',
        )
      : water
        ? t(
            '발생 시점·영향받은 곳',
            'Onset and affected areas',
            '発生時期・影響範囲',
            '发生时间及受影响区域',
            'Inicio y zonas afectadas',
            'Thời điểm và khu vực ảnh hưởng',
          )
        : t(
            '오류 표시·부품 규격',
            'Error code or part size',
            'エラー表示・部品規格',
            '错误代码或零件规格',
            'Código de error o medida',
            'Mã lỗi hoặc cỡ linh kiện',
          ),
    slot: t(
      '방문 가능한 시간',
      'Available times',
      '訪問可能な時間',
      '可上门时间',
      'Horarios disponibles',
      'Thời gian có thể đến',
    ),
  }
}
function checks(e: Entry, lang: Lang) {
  const t = translator(lang)
  const trade = getTrade(e.kind, e.answer)
  return {
    history: t(
      '이전 수리 내역과 보증 여부 확인',
      'Check prior work and warranty',
      '修理履歴・保証の確認',
      '核实维修记录和保修',
      'Revisar historial y garantía',
      'Kiểm tra lịch sử sửa chữa và bảo hành',
    ),
    parts: ['drain', 'leak', 'moisture'].includes(trade)
      ? t(
          '점검 범위와 복구 담당자 확인',
          'Confirm inspection scope and who restores finishes',
          '調査範囲・復旧担当の確認',
          '确认检查范围和修复负责人',
          'Acordar el alcance y quién restaura acabados',
          'Xác nhận phạm vi kiểm tra và bên phục hồi',
        )
      : t(
          '필요 부품·자재와 재고를 기사와 확인',
          'Confirm required parts and stock with the pro',
          '部品・材料の在庫を業者と確認',
          '与师傅确认所需零件和库存',
          'Confirmar piezas y existencias con el profesional',
          'Xác nhận linh kiện và hàng sẵn với thợ',
        ),
    access: t(
      '출입 허가와 방문 시간 조율',
      'Agree on access and timing',
      '入室許可・訪問時間の調整',
      '安排入户许可和时间',
      'Acordar el acceso y la hora',
      'Thống nhất việc vào nhà và lịch hẹn',
    ),
  }
}
export function bidText(e: Entry, lang: Lang, country: string) {
  const t = translator(lang)
  const prep = prepFor(e)
  const labels = fields(e, lang)
  return [
    draft(e, lang, country, !!e.advice, false),
    preferredSamples(e, country, lang),
    ...Object.entries(labels).map(([key, label]) => {
      const value = prep[key as keyof typeof labels]?.trim()
      return value ? label + ' · ' + value : ''
    }),
    t(
      '아래 작업별 포함 여부와 추가 금액을 나눠 주세요.',
      'Please state coverage and extras for each item.',
      '各項目の対象範囲と追加料金を教えてください。',
      '请逐项注明是否包含及附加费。',
      'Detallen qué incluye cada partida y sus extras.',
      'Xin liệt kê các mục đã gồm và phụ phí theo từng phần.',
    ),
    ...itemsFor(e).map((k) => '• ' + itemName(k, lang)),
    t(
      '방문 전 준비할 부품과 재고, 세금 포함 총액, 보증 기간, 견적 유효 기간도 알려 주세요.',
      'Please confirm parts and stock before visiting, total with taxes, warranty and quote expiry.',
      '訪問前に部品・在庫、税込額、保証期間、見積期限もお知らせください。',
      '上门前请确认备件和库存，并说明含税总价、保修期及报价有效期。',
      'Antes de la visita, confirmen piezas, existencias, total con impuestos, garantía y vigencia del presupuesto.',
      'Trước khi đến, xin xác nhận linh kiện, tồn kho, tổng tiền gồm thuế, bảo hành và hạn báo giá.',
    ),
  ]
    .filter(Boolean)
    .join('\n')
}
export function sampleText(e: Entry, lang: Lang, country: string) {
  const t = translator(lang)
  const color = e.tone || e.diagnosis?.tone
  const texture = e.texture || e.diagnosis?.texture
  return [
    t(
      '시공 전에 아래 자재와 가까운 실물 견본을 받아 볼 수 있을까요?',
      'Could you send physical samples matching these references before installation?',
      '施工前に次の材料に近い実物サンプルを送っていただけますか。',
      '施工前可以寄送与以下材料相近的实物样品吗？',
      '¿Podrían enviarme muestras físicas similares antes de la instalación?',
      'Trước thi công, xin gửi mẫu thực tế gần với các vật liệu sau.',
    ),
    guideFor(e.kind, lang).trade,
    prepFor(e).part?.trim(),
    prepFor(e).detail?.trim(),
    [color && finishLabel(color, lang), texture && finishLabel(texture, lang)].filter(Boolean).join(' · '),
    preferredSamples(e, country, lang),
    t(
      '견본 가격, 배송비, 도착 예정일과 재고를 먼저 알려 주세요. 주문은 별도 확인 후 진행할게요.',
      'Please confirm sample price, shipping, ETA and stock first. I will confirm any order separately.',
      'サンプル代、送料、到着日、在庫を先にお知らせください。注文は別途確認します。',
      '请先提供样品价格、运费、预计到达时间及库存。下单需另行确认。',
      'Confirmen primero precio de muestras, envío, fecha de entrega y existencias. Confirmaré el pedido por separado.',
      'Xin báo giá mẫu, phí vận chuyển, ngày nhận và tồn kho trước. Tôi sẽ xác nhận đặt hàng riêng.',
    ),
  ]
    .filter(Boolean)
    .join('\n')
}
function CopyBrief({ text, lang }: { text: string; lang: Lang }) {
  const { t } = useLocale()
  const [copied, setCopied] = useState<{ text: string; ok: boolean }>()
  return (
    <>
      <textarea
        lang={tag(lang)}
        rows={6}
        aria-label={t('요청 문안', 'Request', '依頼文', '请求文本', 'Solicitud', 'Lời đề nghị')}
        readOnly
        value={text}
        onFocus={(ev) => ev.currentTarget.select()}
      />
      <button
        type="button"
        className="link blue"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setCopied({ text, ok: true })
          } catch {
            setCopied({ text, ok: false })
          }
        }}
      >
        <Copy size={16} />
        {t('문안 복사', 'Copy request', '文面をコピー', '复制请求', 'Copiar solicitud', 'Sao chép yêu cầu')}
      </button>
      {copied?.text === text && (
        <small role="status">
          {copied.ok
            ? t('복사했어요.', 'Copied.', 'コピーしました。', '已复制。', 'Copiado.', 'Đã sao chép.')
            : t(
                '직접 선택해 복사해 주세요.',
                'Select and copy manually.',
                '手動でコピーしてください。',
                '请手动复制。',
                'Copia el texto manualmente.',
                'Vui lòng chọn và sao chép.',
              )}
        </small>
      )}
    </>
  )
}
export function EstimateTools({ e, change }: Props) {
  const { lang, t, country } = useLocale()
  const [recipient, setRecipient] = useState<Lang>()
  if (!printable(e) || e.advice?.trade === '관리사무소' || e.advice?.trade === '통신사 고객센터') return null
  const language = recipient || lang
  const prep = prepFor(e)
  const done = prep.checked || []
  const labels = fields(e, lang)
  const update = (v: Partial<VisitPrep>) => change({ visitPrep: { ...prep, ...v } })
  const languageSelect = (
    <select
      value={language}
      aria-label={t(
        '문안 언어',
        'Request language',
        '依頼文の言語',
        '请求语言',
        'Idioma de la solicitud',
        'Ngôn ngữ yêu cầu',
      )}
      onChange={(ev) => setRecipient(ev.target.value as Lang)}
    >
      {langs.map((l) => (
        <option value={l} key={l}>
          {names[l]}
        </option>
      ))}
    </select>
  )
  return (
    <div className="panel estimateTools noPrint">
      <EstimateUpload key={e.id + quoteBasis(e, country)} e={e} change={change} />
      <details>
        <summary>
          <ClipboardCheck size={19} />
          {t(
            '방문 준비와 비교 견적 요청',
            'Prepare for a visit and request bids',
            '訪問準備と相見積もり',
            '上门准备及询价',
            'Preparar visita y pedir ofertas',
            'Chuẩn bị và xin báo giá',
          )}
          {done.length > 0 && <span>{done.length}/3</span>}
        </summary>
        <div className="estStack">
          <small>
            {t(
              '이미 아는 정보만 적으세요. 주소·출입 비밀번호는 제외하세요. 문안을 복사해 업체별로 직접 보낼 수 있어요.',
              'Use known details only. Omit addresses and entry codes. Copy the request to send to each pro.',
              '既知の情報のみ記入。住所・暗証番号は除き、依頼文を各社に送れます。',
              '只填写已知信息。请勿填写地址或门禁密码。可复制并自行发送给各商家。',
              'Usa solo datos conocidos, sin dirección ni códigos de acceso. Copia el texto para cada profesional.',
              'Chỉ ghi thông tin đã biết. Bỏ địa chỉ và mã cửa. Sao chép để tự gửi cho từng đơn vị.',
            )}
          </small>
          {Object.entries(checks(e, lang)).map(([key, title]) => (
            <label className="consent" key={key}>
              <input
                type="checkbox"
                checked={done.includes(key)}
                onChange={(ev) =>
                  update({ checked: ev.target.checked ? [...done, key] : done.filter((x) => x !== key) })
                }
              />
              {title}
            </label>
          ))}
          {Object.entries(labels).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                maxLength={80}
                value={prep[k as keyof typeof labels] || ''}
                onChange={(ev) => update({ [k]: ev.target.value })}
              />
            </label>
          ))}
          {languageSelect}
          <CopyBrief text={bidText(e, language, country)} lang={language} />
        </div>
      </details>
      {['wallpaper', 'tile', 'floor'].includes(prep.trade) && (
        <details>
          <summary>
            <Layers3 size={19} />
            {t(
              '실물 자재 견본 요청',
              'Request material samples',
              '実物サンプルを依頼',
              '申请实物样品',
              'Solicitar muestras',
              'Yêu cầu mẫu vật liệu',
            )}
          </summary>
          <div className="estStack">
            <small>
              {t(
                '비슷한 자재를 찾기 위한 문의 문안입니다. 견본은 판매처에 직접 요청하세요.',
                'These are potential matches. Send the inquiry to a supplier to request samples.',
                '候補を確認する文面です。販売店に直接ご依頼ください。',
                '仅供询问相近材料。请自行联系商家索取样品。',
                'Son posibles coincidencias. Envía la solicitud al proveedor.',
                'Đây là mẫu có thể phù hợp. Vui lòng tự gửi yêu cầu cho nhà cung cấp.',
              )}
            </small>
            <SampleChoice e={e} prep={prep} update={update} />
            {languageSelect}
            <CopyBrief text={sampleText(e, language, country)} lang={language} />
            <SampleTracking e={e} prep={prep} update={update} />
          </div>
        </details>
      )}
    </div>
  )
}
