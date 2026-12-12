import { useEffect, useRef, useState } from 'react'
import { FileScan } from 'lucide-react'
import { currencies } from './countries'
import { entryCurrency, useLocale } from './locale'
import { standalone } from './standalone'
import { prepare, type Entry } from './state'
import { prepareQuote, type Estimate } from './EstimateTypes'
import { EstimateRows } from './EstimateRows'

async function encode(file: File) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return prepare(file)
  if (file.size > 3_000_000) throw Error()
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve('data:application/pdf;base64,' + String(r.result).split(',')[1])
    r.onerror = () => reject(Error())
    r.readAsDataURL(file)
  })
}
type Props = { e: Entry; change: (patch: Partial<Entry>) => void }
export function EstimateUpload({ e, change }: Props) {
  const { t, country } = useLocale()
  const current = entryCurrency(e, country)
  const [file, setFile] = useState<File>()
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(0)
  const [value, setValue] = useState<Estimate>()
  const [selected, setSelected] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [added, setAdded] = useState(false)
  const [name, setName] = useState('')
  const [cost, setCost] = useState('')
  const inflight = useRef<AbortController | undefined>(undefined)
  const picker = useRef<HTMLInputElement>(null)
  useEffect(() => () => inflight.current?.abort(), [])
  if (standalone) return null
  const currency = current || value?.currency || selected
  const count = e.quotes?.length || 0
  const quote = value
    ? prepareQuote(e, country, currency, { ...value, total: cost.replace(',', '.'), provider: name })
    : null
  const message =
    error === 429
      ? t(
          '요청이 많아요. 나중에 다시 시도해 주세요.',
          'Usage limit reached. Try later.',
          '利用上限に達しました。後ほどお試しください。',
          '已达到使用上限，请稍后再试。',
          'Límite alcanzado. Inténtalo más tarde.',
          'Đã đạt giới hạn. Thử lại sau.',
        )
      : error === 503
        ? t(
            '분석 서버에 연결할 수 없어요. 직접 입력해 주세요.',
            'Analysis unavailable. Enter the quote manually.',
            '分析できません。手入力してください。',
            '分析不可用，请手动输入。',
            'Análisis no disponible. Introduce los datos a mano.',
            'Không thể phân tích. Hãy nhập thủ công.',
          )
        : t(
            '한 업체의 견적서만 선명하게 올리거나 직접 입력해 주세요.',
            'Upload a clear quote from one contractor or enter it manually.',
            '1社分の鮮明な見積書を選ぶか手入力してください。',
            '请上传一份清晰的单家报价单或手动输入。',
            'Sube un presupuesto legible de una empresa o introdúcelo manualmente.',
            'Tải báo giá rõ của một nhà cung cấp hoặc nhập thủ công.',
          )
  async function analyze() {
    if (!file || busy || !consent) return
    const controller = new AbortController()
    inflight.current = controller
    setBusy(true)
    setError(0)
    setAdded(false)
    try {
      const data = await encode(file)
      const res = await fetch('/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent: true, file: data }),
        signal: controller.signal,
      })
      if (!res.ok) {
        setError(res.status)
        return
      }
      const result: Estimate = (await res.json()).estimate
      setName(result.provider)
      setCost(result.total || '')
      setSelected('')
      setConfirmed(false)
      setValue(result)
    } catch {
      if (!controller.signal.aborted) setError(400)
    } finally {
      setBusy(false)
      setConsent(false)
      inflight.current = undefined
    }
  }
  return (
    <details>
      <summary>
        <FileScan size={19} />
        {t(
          'AI 견적서 분석',
          'Scan a quote with AI',
          'AIで見積書を読み取る',
          'AI 分析报价单',
          'Analizar presupuesto con IA',
          'Đọc báo giá bằng AI',
        )}
      </summary>
      <div className="estStack">
        {added && (
          <button
            className="link blue"
            type="button"
            onClick={() => document.querySelector('#quote-check')?.scrollIntoView({ block: 'start' })}
          >
            {t(
              '비교표에 추가했어요 · 보기',
              'Added to comparison · View',
              '比較に追加しました · 表示',
              '已添加到比较 · 查看',
              'Añadido a la comparación · Ver',
              'Đã thêm · Xem so sánh',
            )}
          </button>
        )}
        {count >= 4 ? (
          <small>
            {t(
              '최대 4곳까지 비교할 수 있어요.',
              'You can compare up to four quotes.',
              '比較は4件までです。',
              '最多比较四份报价。',
              'Máximo de cuatro presupuestos.',
              'Tối đa bốn báo giá.',
            )}
          </small>
        ) : (
          <>
            <small>
              {t(
                '개인정보를 가린 견적서 1건을 선택하세요. PDF는 5쪽·3 MB 이내예요.',
                'Redact private data first. One quote per image or PDF, up to 5 pages and 3 MB for PDF.',
                '個人情報を隠した見積書1件を選択。PDFは5ページ、3 MBまで。',
                '请先遮盖隐私信息，再选择一份报价单。PDF 最多5页、3 MB。',
                'Oculta los datos personales. Un presupuesto por imagen o PDF de hasta 5 páginas y 3 MB.',
                'Che thông tin cá nhân trước khi chọn một báo giá. PDF tối đa 5 trang và 3 MB.',
              )}
            </small>
            <input
              type="file"
              ref={picker}
              accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
              aria-label={t(
                '견적서 선택',
                'Choose quote',
                '見積書を選択',
                '选择报价单',
                'Elegir presupuesto',
                'Chọn báo giá',
              )}
              disabled={busy}
              onChange={(ev) => {
                setFile(ev.target.files?.[0])
                setValue(undefined)
                setError(0)
                setConsent(false)
                setAdded(false)
                setConfirmed(false)
              }}
            />
            {file && !value && (
              <>
                <label className="consent">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={consent}
                    onChange={(ev) => setConsent(ev.target.checked)}
                  />
                  {t(
                    '견적서 전체를 분석을 위해 OpenAI로 보내는 데 동의해요.',
                    'I agree to send this entire quote to OpenAI for analysis.',
                    '見積書全体を分析のためOpenAIに送信することに同意します。',
                    '我同意将整份报价单发送给 OpenAI 分析。',
                    'Acepto enviar todo el presupuesto a OpenAI para analizarlo.',
                    'Tôi đồng ý gửi toàn bộ báo giá đến OpenAI để phân tích.',
                  )}
                </label>
                <button type="button" className="btn slim" onClick={analyze} disabled={!consent || busy}>
                  {busy
                    ? t('분석 중…', 'Analyzing…', '分析中…', '分析中…', 'Analizando…', 'Đang phân tích…')
                    : t(
                        '견적서 읽기',
                        'Read quote',
                        '読み取る',
                        '读取报价',
                        'Leer presupuesto',
                        'Đọc báo giá',
                      )}
                </button>
              </>
            )}
            {!!error && <small role="alert">{message}</small>}
            {value && (
              <>
                <EstimateRows value={value} />
                <small>
                  {t(
                    '업체명, 금액과 분류를 확인하세요. 비교표에는 같은 공종의 추가비만 따로 더해요. 원본 파일은 기록에 저장하지 않아요.',
                    'Check the name, price and categories. Only matching extras enter the comparison. The source file stays out of saved records.',
                    '会社名、金額、分類を確認。比較では該当項目の追加料金のみを加算します。原本は記録に保存しません。',
                    '请核对公司、金额和分类。比较时只另计对应项目的附加费。记录不含原文件。',
                    'Verifica empresa, importe y categorías. Solo se suman extras coincidentes. El archivo original no se guarda en el historial.',
                    'Kiểm tra tên, giá và phân loại. Chỉ cộng phụ phí đúng mục. Không lưu tệp gốc vào hồ sơ.',
                  )}
                </small>
                <label>
                  {t('업체명', 'Company', '会社名', '公司', 'Empresa', 'Đơn vị')}
                  <input
                    value={name}
                    maxLength={40}
                    onChange={(ev) => {
                      setName(ev.target.value)
                      setConfirmed(false)
                    }}
                  />
                </label>
                <label>
                  {t('견적 총액', 'Quoted total', '総額', '总额', 'Total', 'Tổng tiền')} · {currency}
                  <input
                    inputMode="decimal"
                    value={cost}
                    maxLength={17}
                    onChange={(ev) => {
                      setCost(ev.target.value)
                      setConfirmed(false)
                    }}
                  />
                </label>
                {!current && !value.currency && (
                  <select
                    aria-label={t('통화', 'Currency', '通貨', '币种', 'Divisa', 'Tiền tệ')}
                    value={selected}
                    onChange={(ev) => {
                      setSelected(ev.target.value)
                      setConfirmed(false)
                    }}
                  >
                    <option value="">—</option>
                    {currencies.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                )}
                {!quote ? (
                  <small role="alert">
                    {current && value.currency && value.currency !== current
                      ? t(
                          '문서와 기록의 통화가 달라 비교할 수 없어요.',
                          'Document and report currencies differ.',
                          '記録と異なる通貨は比較できません。',
                          '记录和报价币种不同。',
                          'Las divisas no coinciden.',
                          'Loại tiền khác nhau.',
                        )
                      : t(
                          '통화와 각 금액을 확인하세요. 천 단위 구분 기호는 빼 주세요.',
                          'Check currency and amounts. Omit thousands separators.',
                          '通貨と金額を確認。桁区切りは不要です。',
                          '请核实币种和金额，不带千位分隔符。',
                          'Comprueba divisa e importes sin separadores de miles.',
                          'Kiểm tra loại tiền và giá, bỏ dấu phân cách hàng nghìn.',
                        )}
                  </small>
                ) : (
                  <>
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(ev) => setConfirmed(ev.target.checked)}
                      />
                      {t(
                        '원문과 대조했어요.',
                        'I checked the original.',
                        '原本と照合しました。',
                        '我已核对原件。',
                        'He revisado el original.',
                        'Tôi đã đối chiếu bản gốc.',
                      )}
                    </label>
                    <button
                      type="button"
                      className="btn slim"
                      disabled={!confirmed}
                      onClick={() => {
                        if (!confirmed) return
                        change({ quotes: [...(e.quotes || []), { ...quote, extracted: value }], currency })
                        setFile(undefined)
                        setValue(undefined)
                        setConfirmed(false)
                        setAdded(true)
                        if (picker.current) picker.current.value = ''
                      }}
                    >
                      {t(
                        '견적 비교표에 추가',
                        'Add to comparison',
                        '比較に追加',
                        '添加到比较',
                        'Añadir a comparación',
                        'Thêm vào so sánh',
                      )}
                    </button>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </details>
  )
}
