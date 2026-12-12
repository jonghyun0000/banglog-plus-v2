import { labels } from './workText'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { useState } from 'react'
import { Copy } from 'lucide-react'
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
        className="stack"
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
}: Edit & { tailored: boolean; contactOnly: boolean }) {
  const { t, country, lang } = useLocale()
  const [target, setTarget] = useState<Lang>(),
    [custom, setCustom] = useState<Partial<Record<Lang, EditedDraft>>>({}),
    [notice, setNotice] = useState<{ text: string; status: string }>()
  const language = target || lang
  const auto = draft(e, language, country, tailored, contactOnly)
  const edit = custom[language]
  const text = currentDraft(auto, edit)
  const setCopied = (status: string) => setNotice({ text, status })
  const rows = e.quotes ?? []
  const reset = t('다시 만들기', 'Reset draft', '作り直す', '重新生成', 'Restablecer', 'Tạo lại')
  return (
    <section className="panel quotes" id="repair-draft">
      <div className="line">
        <h2>
          {t(
            '점검 요청서',
            'Inspection request',
            '点検依頼書',
            '检修申请',
            'Solicitud de revisión',
            'Yêu cầu kiểm tra',
          )}
        </h2>
        <RepairSheet e={e} language={language} country={country} text={text} contactOnly={contactOnly} />
      </div>
      <label className="draftLanguage noPrint">
        {t(
          '받는 사람의 언어',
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
      <textarea
        className="draft noPrint"
        aria-label={t('점검 요청 문구', 'Draft message', '依頼文', '申请内容', 'Mensaje', 'Lời nhắn')}
        lang={tag(language)}
        value={text}
        onChange={(ev) => {
          setCustom({ ...custom, [language]: { base: auto, value: ev.target.value } })
          setNotice(undefined)
        }}
      />
      <p className="printOnly" lang={tag(language)}>
        {text}
      </p>
      <div className="row noPrint">
        <button
          className="btn secondary slim"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setCopied(t('복사했어요', 'Copied', 'コピーしました', '已复制', 'Copiado', 'Đã sao chép'))
            } catch {
              setCopied(
                t(
                  '문구를 직접 선택해 주세요.',
                  'Select the text to copy.',
                  '文を選択してコピーしてください。',
                  '请手动选择文字复制。',
                  'Selecciona el texto para copiarlo.',
                  'Hãy chọn văn bản để sao chép.',
                ),
              )
            }
          }}
        >
          <Copy size={16} />
          {t('문구 복사', 'Copy text', '文章をコピー', '复制内容', 'Copiar', 'Sao chép')}
        </button>
        {edit?.base === auto && (
          <button
            className="link"
            onClick={() => {
              setCustom({ ...custom, [language]: undefined })
              setNotice(undefined)
            }}
          >
            {reset}
          </button>
        )}
        <small role="status">{notice?.text === text ? notice.status : null}</small>
      </div>
      <small className="noPrint">
        {t(
          '선택한 증상과 확인한 치수로 만든 초안이에요. 직접 쓴 메모와 사진은 제외하고, 자동으로 전송하지 않아요.',
          'Based on selected symptoms and confirmed measurements. Private notes and photos are excluded. Nothing is sent automatically.',
          '選んだ症状と確認した寸法から作る下書きです。メモと写真は含まず、自動送信しません。',
          '草稿根据所选症状和已确认的尺寸生成，不含个人备注和照片，也不会自动发送。',
          'El borrador usa los síntomas elegidos y las medidas confirmadas. No incluye notas ni fotos y no se envía automáticamente.',
          'Bản nháp dùng triệu chứng đã chọn và số đo đã xác nhận. Không kèm ghi chú hay ảnh và không tự động gửi.',
        )}
      </small>
      {!contactOnly && (
        <>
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
                className="link blue"
                onClick={() => change({ quotes: [...rows, { name: '', cost: '', extra: '' }] })}
              >
                +{' '}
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
        </>
      )}
    </section>
  )
}
