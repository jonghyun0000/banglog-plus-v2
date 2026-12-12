import { urgentText } from './triageSignals'
import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, FileText } from 'lucide-react'
import { Modal } from './Home'
import { emergency, getTrade } from './guide'
import { Schematic } from './Schematic'
import { guideFor } from './guideLocale'
import { entryCurrency, names, tag, translator, useLocale, type Lang } from './locale'
import { itemName, itemsFor } from './quoteCheck'
import type { Entry } from './state'

type SheetProps = {
  e: Entry
  language: Lang
  country: string
  text: string
  contactOnly: boolean
  includeDiagram?: boolean
}

export type EditedDraft = { base: string; value: string }

export function currentDraft(auto: string, edited?: EditedDraft) {
  return edited?.base === auto ? edited.value : auto
}

export function printable(e: Entry) {
  return !(
    urgentText(e.note) ||
    (e.diagnosis?.sign === 'drain_backflow' && e.diagnosis.quality === 'clear') ||
    e.advice?.urgent ||
    e.diagnosis?.urgent ||
    e.diagnosis?.condition === 'retake' ||
    (e.diagnosis?.emergency && e.diagnosis.emergency !== 'none') ||
    (e.advice?.emergency && e.advice.emergency !== 'none') ||
    emergency(e.kind, e.answer)
  )
}

function diagramAllowed(e: Entry, contactOnly: boolean) {
  if (contactOnly || e.answer < 0 || !printable(e)) return false
  const trade = getTrade(e.kind, e.answer)
  if (e.advice?.topic && e.advice.topic !== trade && e.advice.topic !== e.kind) return false
  if (trade === 'wallpaper')
    return (
      e.answer === 0 &&
      (!e.diagnosis || e.diagnosis.condition === 'clear') &&
      !!e.measured &&
      (!e.measuredScope || e.measuredScope === e.scope) &&
      Object.values(e.size).every((n) => Number.isFinite(n) && n > 0)
    )
  return trade === 'leak' || trade === 'drain'
}

// Only this allow-list goes on the printed page. In particular, never render a
// saved photo, room, note, contractor quote, or other editable record field.
export function SheetContent({ e, language, country, text, contactOnly, includeDiagram }: SheetProps) {
  if (!printable(e) || !text.trim()) return null
  const t = translator(language)
  const currency = entryCurrency(e, country)
  const trade = getTrade(e.kind, e.answer)
  const date = new Intl.DateTimeFormat(tag(language), { dateStyle: 'medium' }).format(e.created)
  const title = t(
    '점검 요청서',
    'Inspection request',
    '点検依頼書',
    '检修申请',
    'Solicitud de revisión',
    'Yêu cầu kiểm tra',
  )
  const compact = text.length > 650 || text.split('\n').length > 12
  return (
    <article className={'requestPage' + (compact ? ' requestCompact' : '')} lang={tag(language)}>
      <div className="requestStamp">
        <b>{language === 'ko' ? '방로그' : 'Banglog'} Plus</b>
        {(e.source === 'example' || e.run?.sample) && (
          <b>{t('예시', 'Example', '記入例', '示例', 'Ejemplo', 'Ví dụ')}</b>
        )}
      </div>
      <h2>{title}</h2>
      <div className="requestMeta">
        <b>{guideFor(e.kind, language).name}</b>
        <span>
          {t('기록일', 'Recorded', '記録日', '记录日期', 'Fecha de registro', 'Ngày ghi nhận')} {date}
        </span>
      </div>
      <div className="requestMessage">{text}</div>
      {includeDiagram && diagramAllowed(e, contactOnly) && (
        <figure className="requestIllustration">
          <Schematic
            imperial={country === 'US' && e.units !== 'metric'}
            kind={trade}
            lang={language}
            answer={trade === e.kind ? e.answer : 1}
            {...e.size}
            scope={e.scope}
            scoped={!!e.measuredScope}
            color="#e5dbcb"
          />
          <figcaption>
            {t(
              '증상에 따른 예시도입니다. 실제 구조와 원인은 현장에서 확인해 주세요.',
              'Illustration based on the report. Verify the layout and cause on site.',
              '症状に基づく模式図です。構造と原因は現地でご確認ください。',
              '本图仅为症状示意，实际结构和原因请现场确认。',
              'Esquema orientativo. Confirme la estructura y la causa en el lugar.',
              'Sơ đồ minh họa theo mô tả. Vui lòng xác minh cấu trúc và nguyên nhân tại chỗ.',
            )}
          </figcaption>
        </figure>
      )}
      {!contactOnly && (
        <table>
          <thead>
            <tr>
              <th scope="col">
                {t('견적 항목', 'Quote item', '見積項目', '报价项目', 'Concepto', 'Hạng mục')}
              </th>
              <th scope="col">
                {t('포함 여부', 'Included?', '見積に含むか', '是否包含', '¿Incluido?', 'Đã gồm?')}
              </th>
              <th scope="col">
                {t('추가 비용', 'Extra cost', '追加料金', '额外费用', 'Coste adicional', 'Phụ phí')}
                {currency && ' (' + currency + ')'}
              </th>
            </tr>
          </thead>
          <tbody>
            {itemsFor(e).map((item) => (
              <tr key={item}>
                <th scope="row">{itemName(item, language)}</th>
                <td />
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="requestReply">
        <b>
          {t(
            '담당자 답변과 방문 가능 시간',
            'Reply and availability',
            '回答と訪問可能日時',
            '回复及可上门时间',
            'Respuesta y disponibilidad',
            'Phản hồi và lịch hẹn',
          )}
        </b>
        <div />
        <div />
      </div>
    </article>
  )
}

function Preview({ close, ...props }: SheetProps & { close: () => void }) {
  const { t } = useLocale()
  // Printing the app itself would expose the resident's record, private photos
  // and competing bids. Keep the printable copy outside the application root.
  useLayoutEffect(() => {
    document.body.classList.add('printingRequest')
    return () => document.body.classList.remove('printingRequest')
  }, [])
  const canDraw = diagramAllowed(props.e, props.contactOnly)
  const [includeDiagram, setIncludeDiagram] = useState(false)
  const page = <SheetContent {...props} includeDiagram={includeDiagram} />
  return (
    <>
      <Modal
        close={close}
        title={t(
          '요청서 미리보기',
          'Request preview',
          '依頼書の確認',
          '预览申请',
          'Vista previa',
          'Xem trước yêu cầu',
        )}
      >
        <div className="requestPreview">
          <small>
            {t(
              '직접 고친 문구를 포함해 아래 내용만 인쇄합니다. 사진과 별도 메모, 받은 견적은 제외합니다.',
              'Only the page below will print, including your edits. Photos, separate notes and other quotes stay private.',
              '編集した依頼文を含む下記の内容のみ印刷します。写真や別のメモ、受け取った見積もりは含みません。',
              '只打印下方内容，包括你编辑的文字。不包括照片、单独的备注或收到的报价。',
              'Se imprime el texto editado que ves aquí. Se excluyen fotos, notas aparte y presupuestos recibidos.',
              'Chỉ in nội dung bên dưới, kể cả phần bạn chỉnh sửa. Không kèm ảnh, ghi chú riêng hay báo giá đã nhận.',
            )}
          </small>
          {canDraw && (
            <label className="consent">
              <input
                type="checkbox"
                checked={includeDiagram}
                onChange={(ev) => setIncludeDiagram(ev.target.checked)}
              />
              {t(
                '선택한 조건의 예시도 포함',
                'Include the illustration for my answers',
                '回答に基づく模式図を添付',
                '附上根据选项生成的示意图',
                'Incluir el esquema según mis respuestas',
                'Kèm sơ đồ theo câu trả lời',
              )}
            </label>
          )}
          {page}
          <button className="btn" type="button" onClick={() => window.print()}>
            <Printer size={17} />
            {t(
              '인쇄 또는 PDF 저장',
              'Print or save PDF',
              '印刷・PDF保存',
              '打印或保存 PDF',
              'Imprimir o guardar en PDF',
              'In hoặc lưu PDF',
            )}
          </button>
        </div>
      </Modal>
      {createPortal(<div className="requestPrint">{page}</div>, document.body)}
    </>
  )
}

export function RepairSheet(props: SheetProps) {
  const [open, setOpen] = useState(false)
  const { t } = useLocale()
  if (!printable(props.e)) return null
  const label = t(
    '요청서 미리보기',
    'Request preview',
    '依頼書の確認',
    '预览申请',
    'Vista previa',
    'Xem trước yêu cầu',
  )
  return (
    <>
      <button
        className="sheetTrigger noPrint"
        type="button"
        disabled={!props.text.trim()}
        aria-label={label + ' · PDF · ' + names[props.language]}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <FileText size={16} />
        PDF
      </button>
      {open && <Preview {...props} close={() => setOpen(false)} />}
    </>
  )
}
