import { entryLink } from './LinkLedger'
import { AreaButtons } from './Timeline'
import { guessArea } from './journey'
import { ProofPanel } from './Proof'
import { connectedHome } from './connection'
import { labels } from './workText'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Pencil, Plus, Share2 } from 'lucide-react'
import { useLocale, entryCurrency, langs, names, type Lang, tag } from './locale'
import { currencies } from './countries'
import { Modal } from './Home'
import type { Entry } from './state'
import { draft } from './draft'
import { planForResident, type Recipient } from './residentPlan'
import { QuoteReview } from './QuoteReview'
import { RepairSheet } from './RepairSheet'

type Edit = { e: Entry; change: (patch: Partial<Entry>) => void }
function Currency({ e, change }: Edit) {
  const { country, t } = useLocale()
  const locked =
    e.actualCost !== undefined ||
    e.quotes?.some((q) => !!q.cost || Object.values(q.review?.items ?? {}).some((v) => !!v?.fee))
  return (
    <label className="currencyChoice">
      {t('기록 통화', 'Report currency', '記録の通貨', '记录币种', 'Moneda del informe', 'Tiền tệ')}
      <select
        value={entryCurrency(e, country)}
        disabled={locked}
        onChange={(ev) => change({ currency: ev.target.value })}
      >
        <option value="">
          {t('통화 선택', 'Choose currency', '通貨を選択', '选择币种', 'Elige moneda', 'Chọn tiền tệ')}
        </option>
        {currencies.map((id) => (
          <option key={id}>{id}</option>
        ))}
      </select>
    </label>
  )
}
export function SaveDialog({
  e,
  close,
  save,
  previouslySavedPhotos = false,
}: {
  previouslySavedPhotos?: boolean
  e: Entry
  close: () => void
  save: (record: Entry) => Promise<void>
}) {
  const { t, recordError, country, saveLabel, lang } = useLocale()
  const [copy, setCopy] = useState<Entry>(() => ({ ...e, room: e.room ?? guessArea(e.note, lang) })),
    [photo, setPhoto] = useState(previouslySavedPhotos),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false)
  const l = labels(lang)
  const currency = entryCurrency(copy, country)
  return (
    <Modal title={saveLabel} close={close}>
      <form
        className="stack saveReport"
        onSubmit={async (ev) => {
          ev.preventDefault()
          if (saving) return
          setSaving(true)
          try {
            await save({
              ...copy,
              outcome: copy.done ? copy.outcome : undefined,
              currency: currency || undefined,
              image: photo || e.source === 'example' ? copy.image : undefined,
              afterPhoto: photo ? copy.afterPhoto : undefined,
            })
          } catch {
            setError(recordError)
            setSaving(false)
          }
        }}
      >
        <small>
          {t(
            '설명과 견적은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 기록도 사라져요.',
            'Reports and quotes stay in this browser. Clearing browser data deletes them.',
            '記録と見積もりはこのブラウザだけに保存されます。ブラウザのデータを消すと失われます。',
            '记录和报价仅保存在本浏览器中。清除浏览器数据会将其删除。',
            'Los informes y presupuestos solo se guardan en este navegador. Se pierden al borrar los datos.',
            'Hồ sơ và báo giá chỉ lưu trong trình duyệt này và sẽ mất khi xóa dữ liệu.',
          )}
        </small>
        <label>
          {t('공간 이름', 'Room or area', '場所', '房间或位置', 'Habitación o zona', 'Phòng hoặc khu vực')}
          <input
            maxLength={45}
            value={copy.room || ''}
            onChange={(ev) => setCopy({ ...copy, room: ev.target.value })}
          />
        </label>
        <AreaButtons
          value={copy.room}
          recent={[connectedHome()?.room || '']}
          change={(room) => setCopy({ ...copy, room })}
        />
        <details className="optionalNotes">
          <summary>
            {t('메모 추가', 'Add a note', 'メモを追加', '添加备注', 'Añadir nota', 'Thêm ghi chú')}
          </summary>
          <label>
            {t('메모', 'Notes', 'メモ', '备注', 'Notas', 'Ghi chú')}
            <textarea
              maxLength={500}
              value={copy.memo || ''}
              onChange={(ev) => setCopy({ ...copy, memo: ev.target.value })}
            />
          </label>
        </details>
        <label className="consent">
          <input
            type="checkbox"
            checked={!!copy.done}
            disabled={!!entryLink(e)}
            onChange={(ev) => setCopy({ ...copy, done: ev.target.checked })}
          />
          {t(
            '수리를 마쳤어요',
            'Repair completed',
            '修理が終わりました',
            '维修完成',
            'Reparación terminada',
            'Đã sửa xong',
          )}
        </label>
        {copy.done && (
          <>
            <details className="workCard">
              <summary>{l.audit}</summary>
              <label>
                {l.trade}
                <select
                  value={copy.outcome?.trade || ''}
                  onChange={(event) =>
                    setCopy({
                      ...copy,
                      outcome: event.target.value
                        ? {
                            trade: event.target.value as Kind,
                            cause: copy.outcome?.cause || '',
                            fix: copy.outcome?.fix || '',
                          }
                        : undefined,
                    })
                  }
                >
                  <option value="">—</option>
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {guideFor(k, lang).name}
                    </option>
                  ))}
                </select>
              </label>
              {copy.outcome && (
                <>
                  <label>
                    {l.cause}
                    <input
                      maxLength={160}
                      value={copy.outcome.cause}
                      onChange={(event) =>
                        setCopy({ ...copy, outcome: { ...copy.outcome!, cause: event.target.value } })
                      }
                    />
                  </label>
                  <label>
                    {l.fix}
                    <input
                      maxLength={240}
                      value={copy.outcome.fix}
                      onChange={(event) =>
                        setCopy({ ...copy, outcome: { ...copy.outcome!, fix: event.target.value } })
                      }
                    />
                  </label>
                </>
              )}
            </details>
            {e.source !== 'example' && !e.run?.sample && (
              <ProofPanel
                value={copy}
                currency={currency}
                update={(patch) => setCopy((item) => ({ ...item, ...patch }))}
              />
            )}
            <Currency e={copy} change={(patch) => setCopy({ ...copy, ...patch })} />
            <label>
              {t('실제 지출', 'Amount paid', '支払額', '实际支出', 'Importe pagado', 'Chi phí thực tế')}{' '}
              {currency}
              <input
                min="0"
                step="any"
                max="999999999999"
                type="number"
                disabled={!currency}
                value={copy.actualCost ?? ''}
                onChange={(ev) =>
                  setCopy({
                    ...copy,
                    currency,
                    actualCost: ev.target.value ? Number(ev.target.value) : undefined,
                  })
                }
              />
            </label>
            <label>
              {t(
                '사용한 자재 품번',
                'Material code',
                '使用した品番',
                '材料型号',
                'Código del material',
                'Mã vật liệu',
              )}
              <input
                maxLength={60}
                value={copy.actualCode || ''}
                onChange={(ev) => setCopy({ ...copy, actualCode: ev.target.value })}
              />
            </label>
          </>
        )}
        {((copy.image && e.source !== 'example') || copy.afterPhoto) && (
          <>
            <label className="consent">
              <input type="checkbox" checked={photo} onChange={(ev) => setPhoto(ev.target.checked)} />
              {t(
                '사진도 이 기기에 저장',
                'Keep photos on this device',
                '写真も端末に保存',
                '在本机保存照片',
                'Guardar fotos en este dispositivo',
                'Lưu ảnh trên thiết bị này',
              )}
            </label>
            <small>
              {t(
                '체크를 해제하고 다시 저장하면 기존 사진은 삭제돼요.',
                'Saving unchecked removes previously stored photos.',
                'チェックを外して保存すると以前の写真は削除されます。',
                '取消勾选再保存将删除已有照片。',
                'Si guardas sin marcar, se borrarán las fotos anteriores.',
                'Bỏ chọn rồi lưu sẽ xóa ảnh đã lưu trước đó.',
              )}
            </small>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={saving}>
          {t(
            '이 기기에 저장',
            'Save on device',
            '端末に保存',
            '保存到本机',
            'Guardar en el dispositivo',
            'Lưu trên thiết bị',
          )}
        </button>
      </form>
    </Modal>
  )
}

type DraftProps = {
  e: Entry
  change?: Edit['change']
  tailored: boolean
  contactOnly: boolean
  requestId?: number
  managerFirst?: boolean
  target?: Recipient
}

export function Quotes({
  e,
  tailored,
  contactOnly,
  target: preferred,
  managerFirst = false,
  requestId = 0,
}: DraftProps) {
  const { t, lang, country } = useLocale()
  const [target, setTarget] = useState<Lang>()
  const { issue, role, cause, recipients } = planForResident(e, country)
  const isp = contactOnly && (e.advice?.trade === '통신사 고객센터' || e.advice?.topic === 'internet')
  const available: Recipient[] = []
  if (!isp && role !== 'owner') available.push('landlord')
  if (!isp) available.push('office')
  if ((!contactOnly && issue !== 'deposit') || isp) available.push('provider')
  const labels = {
    landlord: t('집주인', 'Landlord', '大家さん', '房东', 'Propietario', 'Chủ nhà'),
    office: t('관리실', 'Manager', '管理室', '物业', 'Gestión', 'Ban quản lý'),
    provider: t('수리 업체', 'Repair pro', '修理業者', '维修公司', 'Técnico', 'Thợ sửa'),
  }
  // Keep the quick quote for a repair without a selected role or cause.
  const first = recipients[0]
  const initial =
    issue === 'deposit'
      ? 'landlord'
      : managerFirst
        ? 'office'
        : !role && cause === 'unknown' && first === 'landlord'
          ? 'provider'
          : first
  const conditions = [e.id, e.kind, e.answer, e.advice?.topic, issue, role, cause, tailored, contactOnly]
  const scenario = JSON.stringify([...conditions, requestId, preferred, managerFirst])
  const [recipient, setRecipient] = useState<{ scenario: string; to: Recipient }>()
  // A direct link from the action plan overrides a previous manual selection once.
  if (recipient && recipient.scenario !== scenario) setRecipient(undefined)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const language = target ?? lang
  const requested = recipient?.scenario === scenario ? recipient.to : preferred
  const to =
    requested && available.includes(requested)
      ? requested
      : available.includes(initial)
        ? initial
        : available[0]
  const auto = draft(e, language, country, tailored, contactOnly, to)
  // Restore edits only for the same recipient, language and repair details.
  const context = JSON.stringify([...conditions, e.follow, language, country, to, auto])
  const text = edits[context] ?? auto
  function update(value: string) {
    setEdits((previous) => {
      const next = { ...previous }
      if (value === auto) delete next[context]
      else next[context] = value
      return next
    })
  }
  return (
    <section id="repair-draft">
      {available.length > 1 && (
        <fieldset className="draftRecipient noPrint">
          <legend className="draftHidden">
            {t(
              '누구에게 보낼까요?',
              'Who is the message for?',
              'どなたに送りますか？',
              '发给谁？',
              '¿A quién va dirigido?',
              'Gửi cho ai?',
            )}
          </legend>
          <div>
            {available.map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === to}
                onClick={() => setRecipient({ scenario, to: id })}
              >
                {labels[id]}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <MessageBody
        key={context}
        text={text}
        language={language}
        change={update}
        reset={text === auto ? undefined : () => update(auto)}
        tools={
          <>
            <label className="draftLanguage noPrint">
              <span className="draftHidden">
                {t(
                  '문자 언어',
                  'Recipient’s language',
                  '相手の言語',
                  '收件人语言',
                  'Idioma del destinatario',
                  'Ngôn ngữ người nhận',
                )}
              </span>
              <select
                value={language}
                onChange={(ev) => {
                  setTarget(ev.target.value as Lang)
                }}
              >
                {langs.map((id) => (
                  <option key={id} value={id}>
                    {names[id]}
                  </option>
                ))}
              </select>
            </label>

            <RepairSheet
              e={e}
              language={language}
              country={country}
              text={text}
              contactOnly={contactOnly || to !== 'provider'}
            />
          </>
        }
      />
    </section>
  )
}

type MessageProps = {
  text: string
  language: Lang
  tools: React.ReactNode
  change: (text: string) => void
  reset?: () => void
}

function MessageBody({ text, language, tools, change, reset }: MessageProps) {
  const { t } = useLocale()
  const [editing, setEditing] = useState(!text.trim())
  const [long, setLong] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState<'copied' | 'manual' | 'shareError'>()
  const field = useRef<HTMLTextAreaElement>(null)
  const body = useRef<HTMLParagraphElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const showAll = expanded || notice === 'manual'
  const shareable =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ text }))
  const isBlank = !text.trim()

  useLayoutEffect(() => {
    if (editing) {
      field.current?.focus()
      return
    }
    const node = body.current
    if (!node) return
    const measure = () => setLong(node.clientHeight > parseFloat(getComputedStyle(node).lineHeight) * 8 + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [editing])

  useLayoutEffect(() => {
    if (!notice) return
    if (notice === 'manual') {
      if (field.current) {
        field.current.focus({ preventScroll: true })
        field.current.select()
        field.current.setSelectionRange(0, field.current.value.length)
      } else if (body.current) {
        const selection = window.getSelection()
        const range = document.createRange()
        range.selectNodeContents(body.current)
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
    }
    feedback.current?.scrollIntoView({ block: 'nearest' })
  }, [notice])

  async function copyMessage() {
    if (isBlank) return
    setNotice(undefined)
    try {
      await navigator.clipboard.writeText(text)
      setNotice('copied')
    } catch {
      setNotice('manual')
    }
  }
  async function shareMessage() {
    if (isBlank || !shareable) return
    setNotice(undefined)
    try {
      await navigator.share({ text })
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setNotice('shareError')
    }
  }
  return (
    <>
      {editing ? (
        <textarea
          ref={field}
          rows={6}
          className="draft noPrint"
          aria-label={t('점검 요청 문구', 'Draft message', '依頼文', '申请内容', 'Mensaje', 'Lời nhắn')}
          lang={tag(language)}
          value={text}
          onChange={(ev) => {
            change(ev.target.value)
            setNotice(undefined)
          }}
        />
      ) : (
        <div className="draftPaper noPrint">
          <div className="draftWindow" data-folded={long && !showAll}>
            <p id="draft-content" lang={tag(language)} ref={body}>
              {text}
            </p>
          </div>
          {long && notice !== 'manual' && (
            <button
              type="button"
              className="draftExpand"
              aria-controls="draft-content"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded
                ? t('접기', 'Show less', '閉じる', '收起', 'Ver menos', 'Thu gọn')
                : t(
                    '전체 문구 보기',
                    'Read full message',
                    '全文を見る',
                    '查看全文',
                    'Ver mensaje completo',
                    'Xem đầy đủ',
                  )}
              <ChevronDown size={16} aria-hidden />
            </button>
          )}
        </div>
      )}
      <p className="printOnly" lang={tag(language)}>
        {text}
      </p>
      <div className="sendActions noPrint">
        <button type="button" className="btn copyMessage" disabled={isBlank} onClick={copyMessage}>
          {notice === 'copied' ? <Check size={18} aria-hidden /> : <Copy size={17} aria-hidden />}
          {notice === 'copied'
            ? t('다시 복사', 'Copy again', 'もう一度コピー', '再次复制', 'Copiar de nuevo', 'Sao chép lại')
            : t(
                '문자 복사하기',
                'Copy message',
                '文をコピー',
                '复制消息',
                'Copiar mensaje',
                'Sao chép tin nhắn',
              )}
        </button>
        {shareable && (
          <button
            type="button"
            className="btn secondary shareMessage"
            disabled={isBlank}
            onClick={shareMessage}
          >
            <Share2 size={17} aria-hidden />
            {t('공유하기', 'Share', '共有', '分享', 'Compartir', 'Chia sẻ')}
          </button>
        )}
      </div>
      <div
        ref={feedback}
        className="draftNotice noPrint"
        role="status"
        aria-atomic="true"
        data-error={notice !== 'copied'}
      >
        {notice === 'copied' &&
          t(
            '복사했어요. 문자나 카카오톡에서 받는 분을 고른 뒤 입력 칸에 붙여넣으세요.',
            'Copied. Open a conversation and paste the text into the message box.',
            'コピーしました。送信相手を選び、入力欄に貼り付けてください。',
            '已复制。请选择收件人，在输入框中粘贴。',
            'Copiado. Abre el chat del destinatario y pega el texto en el cuadro del mensaje.',
            'Đã sao chép. Chọn người nhận và dán vào ô tin nhắn.',
          )}
        {notice === 'manual' &&
          t(
            '자동 복사가 안 돼요. 위 문자를 선택해 ‘복사’를 누르세요.',
            'Copy failed. Select the message above and choose Copy.',
            'コピーできませんでした。上の文を選択し、「コピー」を押してください。',
            '复制失败。请选择上面的文字，然后点“复制”。',
            'No se pudo copiar. Selecciona el mensaje y elige Copiar.',
            'Không thể tự sao chép. Chọn tin nhắn ở trên rồi nhấn Sao chép.',
          )}
        {notice === 'shareError' &&
          t(
            '공유 화면을 열지 못했어요. 문자를 복사해 직접 보내세요.',
            'Sharing unavailable. Copy the message instead.',
            '共有できません。文をコピーしてお送りください。',
            '无法分享，请复制后自行发送。',
            'No se pudo compartir. Copia el mensaje para enviarlo.',
            'Không thể chia sẻ. Hãy sao chép tin nhắn để gửi.',
          )}
      </div>
      <div className="draftTools noPrint">
        <button
          type="button"
          aria-pressed={editing}
          disabled={editing && isBlank}
          onClick={() => {
            setEditing(!editing)
            setNotice(undefined)
          }}
        >
          {editing ? <Check size={16} aria-hidden /> : <Pencil size={15} aria-hidden />}
          {editing
            ? t('수정 완료', 'Done', '完了', '完成', 'Listo', 'Xong')
            : t('문구 수정', 'Edit', '編集', '修改', 'Editar', 'Chỉnh sửa')}
        </button>
        {tools}
        {editing && reset && (
          <button
            type="button"
            className="draftReset"
            onClick={() => {
              reset()
              setNotice(undefined)
              field.current?.focus()
            }}
          >
            {t(
              '원문 복원',
              'Restore original',
              '元の文に戻す',
              '恢复原文',
              'Restaurar original',
              'Khôi phục bản gốc',
            )}
          </button>
        )}
      </div>
    </>
  )
}

export function QuoteComparison({ e, change }: Edit) {
  const { t, lang, country } = useLocale()
  const rows = e.quotes ?? []
  return (
    <section className="quoteHeading" id="quote-check">
      <h3>
        {t(
          '받은 견적 비교',
          'Compare quotes',
          '見積もり比較',
          '比较报价',
          'Comparar presupuestos',
          'So sánh báo giá',
        )}
      </h3>
      {!rows.length && (
        <small>
          {t(
            '업체별로 빠진 작업과 추가비를 확인하고 같은 항목끼리 비교하세요.',
            'Check for missing work and extra costs before comparing totals.',
            '見積もりごとの抜けや追加料金を確認して、同じ条件で比較できます。',
            '检查漏项和附加费，再按相同项目比较。',
            'Comprueba qué falta y qué se cobra aparte antes de comparar.',
            'Kiểm tra các mục còn thiếu và phụ phí trước khi so sánh.',
          )}
        </small>
      )}
      {rows.length > 0 && (
        <>
          <Currency e={e} change={change} />
          <QuoteReview e={e} change={change} language={lang} />
        </>
      )}
      {rows.length < 4 && (
        <button
          type="button"
          className="btn secondary"
          onClick={() => {
            change({ quotes: [...rows, { name: '', cost: '', extra: '' }] })
            const nextField = entryCurrency(e, country)
              ? '#quote-check .checkCompany:last-of-type .quoteInputs input'
              : '#quote-check .currencyChoice select'
            requestAnimationFrame(() => document.querySelector<HTMLElement>(nextField)?.focus())
          }}
        >
          <Plus size={20} />
          {t(
            '받은 견적 추가',
            'Add a quote',
            '見積もりを追加',
            '添加报价',
            'Añadir presupuesto',
            'Thêm báo giá',
          )}
        </button>
      )}
    </section>
  )
}
