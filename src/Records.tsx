import { labels } from './workText'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { useRef, useState } from 'react'
import { Check, Copy, Plus } from 'lucide-react'
import { useLocale, entryCurrency, langs, names, type Lang, tag } from './locale'
import { currencies } from './countries'
import { Modal } from './Home'
import type { Entry } from './state'
import { draft } from './draft'
import { QuoteReview } from './QuoteReview'
import { RepairSheet, currentDraft, type EditedDraft } from './RepairSheet'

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
  const [copy, setCopy] = useState(e),
    [photo, setPhoto] = useState(previouslySavedPhotos),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false)
  const { t, recordError, country, saveLabel, lang } = useLocale()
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
              image: photo || e.source === 'example' ? e.image : undefined,
              afterPhoto: photo ? e.afterPhoto : undefined,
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
        <label>
          {t('메모', 'Notes', 'メモ', '备注', 'Notas', 'Ghi chú')}
          <textarea
            maxLength={500}
            value={copy.memo || ''}
            onChange={(ev) => setCopy({ ...copy, memo: ev.target.value })}
          />
        </label>
        <label className="consent">
          <input
            type="checkbox"
            checked={!!copy.done}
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
        {((e.image && e.source !== 'example') || e.afterPhoto) && (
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

export function Quotes({
  e,
  change,
  tailored,
  contactOnly,
  managerFirst = false,
}: Edit & { tailored: boolean; contactOnly: boolean; managerFirst?: boolean }) {
  const { t, country, lang } = useLocale()
  const [target, setTarget] = useState<Lang>(),
    [recipient, setRecipient] = useState<boolean>(),
    [custom, setCustom] = useState<Partial<Record<string, EditedDraft>>>({}),
    [notice, setNotice] = useState<{ text: string; copied: boolean; touch: boolean }>()
  const message = useRef<HTMLTextAreaElement>(null)
  const language = target || lang
  const toManager = !contactOnly && (recipient ?? managerFirst)
  const editKey = language + (toManager ? '-manager' : '-service')
  const auto = draft(e, language, country, tailored, contactOnly, toManager)
  const edit = custom[editKey]
  const text = currentDraft(auto, edit)
  const copied = notice?.text === text ? notice.copied : undefined
  async function copyMessage() {
    const field = message.current
    if (!field || !text.trim()) return
    const touch = window.matchMedia('(pointer: coarse)').matches
    try {
      await navigator.clipboard.writeText(text)
      setNotice({ text, copied: true, touch })
    } catch {
      // Some browsers deny clipboard access. Select the entire message for a manual copy.
      if (!field.isConnected || field.value !== text || !field.getClientRects().length) return
      field.focus({ preventScroll: true })
      field.select()
      field.setSelectionRange(0, text.length)
      setNotice({ text, copied: false, touch })
    }
  }
  const rows = e.quotes ?? []
  const reset = t(
    '원래 문구로 되돌리기',
    'Restore original text',
    '元の文に戻す',
    '恢复原文',
    'Restaurar texto original',
    'Khôi phục lời nhắn gốc',
  )
  return (
    <section className="panel quotes" id="repair-draft">
      {!contactOnly && (
        <fieldset className="draftRecipient noPrint">
          <legend>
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
            {[true, false].map((isManager) => (
              <button
                type="button"
                key={String(isManager)}
                aria-pressed={isManager === toManager}
                onClick={() => {
                  setRecipient(isManager)
                  setNotice(undefined)
                }}
              >
                {isManager === toManager && <Check size={19} aria-hidden />}
                {isManager
                  ? t(
                      '관리실·집주인',
                      'Manager or landlord',
                      '管理会社・大家',
                      '物业或房东',
                      'Administración o propietario',
                      'Ban quản lý hoặc chủ nhà',
                    )
                  : t(
                      '수리 업체',
                      'Repair service',
                      '修理業者',
                      '维修公司',
                      'Servicio técnico',
                      'Thợ sửa chữa',
                    )}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p className="draftInfo noPrint" id="draft-info">
        {t(
          '아래 글을 복사해 문자나 카카오톡에 붙여넣으세요. 자동으로 보내지 않아요.',
          'Copy the message below and paste it into your messaging app. Nothing is sent automatically.',
          '下の文をコピーして、メッセージアプリに貼り付けてください。自動送信はしません。',
          '复制下方文字，粘贴到短信或聊天应用中。不会自动发送。',
          'Copia el texto y pégalo en tu aplicación de mensajes. No se envía automáticamente.',
          'Sao chép nội dung bên dưới rồi dán vào ứng dụng nhắn tin. Tin nhắn không tự gửi.',
        )}
      </p>
      <label className="draftLanguage noPrint">
        {t(
          '문자 언어',
          'Recipient’s language',
          '相手の言語',
          '收件人语言',
          'Idioma del destinatario',
          'Ngôn ngữ người nhận',
        )}
        <select
          value={language}
          onChange={(ev) => {
            setTarget(ev.target.value as Lang)
            setNotice(undefined)
          }}
        >
          {langs.map((id) => (
            <option key={id} value={id}>
              {names[id]}
            </option>
          ))}
        </select>
      </label>
      {edit && edit.base !== auto && (
        <small className="noPrint" role="status">
          {t(
            '조건이 바뀌어 새 초안을 표시합니다. 앞서 편집한 문구는 이전 조건을 선택하면 다시 볼 수 있어요.',
            'The details changed, so you see a fresh draft. Restore the earlier choices to see your previous edits.',
            '条件が変わったため新しい下書きを表示しています。前の条件に戻すと編集内容を確認できます。',
            '条件已更改，现显示新草稿。恢复先前的选项可以查看原来的修改。',
            'Los datos cambiaron. Vuelve a las opciones anteriores para ver los cambios que hiciste al borrador.',
            'Thông tin đã thay đổi. Chọn lại các điều kiện trước đó để xem nội dung từng chỉnh sửa.',
          )}
        </small>
      )}
      <button
        className="btn copyMessage noPrint"
        type="button"
        disabled={!text.trim()}
        onClick={copyMessage}
        aria-describedby="draft-info"
      >
        {copied ? <Check size={22} /> : <Copy size={21} />}
        {copied
          ? t('다시 복사하기', 'Copy again', 'もう一度コピー', '再次复制', 'Copiar de nuevo', 'Sao chép lại')
          : t(
              '문자 내용 복사하기',
              'Copy message',
              'メッセージをコピー',
              '复制消息',
              'Copiar mensaje',
              'Sao chép tin nhắn',
            )}
      </button>
      <div className="draftNotice noPrint" role="status" aria-atomic="true" data-error={copied === false}>
        {copied === true &&
          (notice?.touch
            ? t(
                '복사했어요. 문자나 카카오톡에서 받는 분을 고르고, 입력 칸을 길게 눌러 ‘붙여넣기’를 선택하세요.',
                'Copied. Open a conversation in your messaging app. Press and hold the text box and choose Paste.',
                'コピーしました。送信相手の画面で入力欄を長押しし、「ペースト」を選んでください。',
                '已复制。打开收件人的聊天窗口，长按输入框，选择“粘贴”。',
                'Texto copiado. Abre el chat de la persona, mantén pulsado el cuadro de texto y elige Pegar.',
                'Đã sao chép. Mở cuộc trò chuyện với người nhận, nhấn giữ ô nhập và chọn Dán.',
              )
            : t(
                '복사했어요. 보낼 대화창의 입력 칸에서 ‘붙여넣기’를 선택하세요.',
                'Copied. Open the chat and choose Paste in the message box.',
                'コピーしました。相手のチャットの入力欄で「貼り付け」を選びます。',
                '已复制。打开收件人的聊天窗口，在输入框中选择“粘贴”。',
                'Texto copiado. Abre el chat y elige Pegar en el cuadro de texto.',
                'Đã sao chép. Mở cuộc trò chuyện và chọn Dán trong ô nhập.',
              ))}
        {copied === false &&
          (notice?.touch
            ? t(
                '자동 복사가 안 돼요. 아래 글을 길게 눌러 ‘전체 선택’ 후 ‘복사’를 누르세요.',
                'Could not copy. Press and hold the message below, choose Select All, then Copy.',
                'コピーできませんでした。下の文を長押しし、「すべて選択」→「コピー」を選んでください。',
                '无法自动复制。长按下方文字，选择“全选”，再选“复制”。',
                'No se pudo copiar. Mantén pulsado el texto, elige Seleccionar todo y después Copiar.',
                'Không thể sao chép tự động. Nhấn giữ nội dung bên dưới, chọn Chọn tất cả rồi Sao chép.',
              )
            : t(
                '자동 복사가 안 돼요. 선택된 글 위에서 마우스 오른쪽 버튼을 누르고 ‘복사’를 선택하세요.',
                'Could not copy. Right-click the selected message and choose Copy.',
                'コピーできませんでした。選択された文を右クリックして「コピー」を選んでください。',
                '无法自动复制。右键单击选中的文字，然后选择“复制”。',
                'No se pudo copiar. Haz clic derecho en el texto seleccionado y elige Copiar.',
                'Không thể sao chép tự động. Nhấp chuột phải vào nội dung đã chọn rồi chọn Sao chép.',
              ))}
      </div>
      <textarea
        ref={message}
        rows={8}
        className="draft noPrint"
        aria-label={t('점검 요청 문구', 'Draft message', '依頼文', '申请内容', 'Mensaje', 'Lời nhắn')}
        lang={tag(language)}
        value={text}
        onChange={(ev) => {
          setCustom({ ...custom, [editKey]: { base: auto, value: ev.target.value } })
          setNotice(undefined)
        }}
      />
      <p className="printOnly" lang={tag(language)}>
        {text}
      </p>
      <small className="noPrint">
        {t(
          '글을 눌러 고칠 수 있어요. 사진과 메모는 포함되지 않아요.',
          'Tap the message to edit it. Photos and notes are not included.',
          '文をタップして編集できます。写真とメモは含まれません。',
          '点按文字可修改。内容不含照片和备注。',
          'Toca el mensaje para editarlo. No incluye fotos ni notas.',
          'Chạm vào tin nhắn để sửa. Không đính kèm ảnh hay ghi chú.',
        )}
      </small>
      <div className="draftActions noPrint">
        <RepairSheet
          e={e}
          language={language}
          country={country}
          text={text}
          contactOnly={contactOnly || toManager}
        />
        {edit?.base === auto && (
          <button
            className="link blue"
            type="button"
            onClick={() => {
              setCustom({ ...custom, [editKey]: undefined })
              setNotice(undefined)
              message.current?.focus()
            }}
          >
            {reset}
          </button>
        )}
      </div>
      {!contactOnly && (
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
              <QuoteReview e={e} change={change} language={language} />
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
      )}
    </section>
  )
}
