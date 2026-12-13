import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ChevronDown, FileScan, Files, X } from 'lucide-react'
import { amount, useLocale } from './locale'
import { assetDraft, encodeDocument, type ScannedAsset, type ScannedReceipt } from './documentScan'
import type { Asset } from './House'
import { standalone } from './standalone'

export type { ScannedReceipt } from './documentScan'

type AssetProps = { onAsset: (asset: Asset) => void }
type ReceiptProps = { onReceipt: (receipt: ScannedReceipt) => void }
export function ScanAsset(props: AssetProps) {
  return <Reader {...props} />
}
export function ScanReceipt(props: ReceiptProps) {
  return <Reader {...props} />
}

function Reader(props: AssetProps | ReceiptProps) {
  const { lang, t } = useLocale()
  const receipt = 'onReceipt' in props
  const panel = useRef<HTMLDetailsElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | null>(null)
  const [file, setFile] = useState<File>()
  const [asset, setAsset] = useState<ScannedAsset>()
  const [payment, setPayment] = useState<ScannedReceipt>()
  const [error, setError] = useState(0)
  const [busy, setBusy] = useState(false)
  const [encoded, setEncoded] = useState('')
  const [expanded, setExpanded] = useState(false)
  useEffect(() => () => active.current?.abort(), [])
  // Prepare the local preview without transmitting anything. The consent button sends this exact file.
  useEffect(() => {
    if (!file) return
    let current = true
    encodeDocument(file).then(
      (data) => {
        if (current) setEncoded(data)
      },
      () => {
        if (current) setError(400)
      },
    )
    return () => {
      current = false
    }
  }, [file])
  if (standalone) return null
  const title = receipt
    ? t(
        '영수증에서 결제액 읽기',
        'Read a payment receipt',
        '領収書の支払額を読み取る',
        '读取收据实付金额',
        'Leer el importe del recibo',
        'Đọc số tiền trên biên lai',
      )
    : t(
        '라벨·보증서로 등록',
        'Scan a label or warranty',
        'ラベル・保証書から登録',
        '扫描标签或保修单',
        'Escanear etiqueta o garantía',
        'Quét nhãn hoặc phiếu bảo hành',
      )
  const message =
    error === 429
      ? t(
          '요청이 많아요. 잠시 후 다시 시도해 주세요.',
          'Limit reached. Try again later.',
          'しばらくしてからお試しください。',
          '已达使用上限，请稍后再试。',
          'Límite alcanzado. Inténtalo más tarde.',
          'Đã đạt giới hạn. Hãy thử lại sau.',
        )
      : error === 413 || error === 400
        ? t(
            '사진이나 5쪽·3 MB 이내 PDF를 선택하세요.',
            'Choose a photo or a PDF up to 5 pages and 3 MB.',
            '写真または5ページ、3 MB以内のPDFを選んでください。',
            '请选择照片或不超过5页、3 MB的PDF。',
            'Elige una foto o un PDF de hasta 5 páginas y 3 MB.',
            'Chọn ảnh hoặc PDF tối đa 5 trang và 3 MB.',
          )
        : error === 422
          ? receipt
            ? t(
                '실제 결제액과 통화가 보이는 영수증 한 장을 올리거나 직접 입력하세요.',
                'Upload one receipt showing the amount paid and currency, or enter them manually.',
                '支払い済みの金額と通貨の見える領収書を1枚選ぶか、手入力してください。',
                '请上传一张标明实付金额和币种的收据，或手动填写。',
                'Sube un recibo con el importe pagado y la divisa o introduce los datos a mano.',
                'Chọn một biên lai rõ số tiền đã trả và loại tiền hoặc nhập thủ công.',
              )
            : t(
                '제품 한 개의 이름이나 품번이 잘 보이는 자료를 선택해 주세요.',
                'Choose a clear document with one product name or code.',
                '製品1件の名称か品番が見える資料を選んでください。',
                '请提供能看清单件产品名称或型号的资料。',
                'Elige un documento legible con el nombre o código de un producto.',
                'Chọn tài liệu rõ tên hoặc mã của một sản phẩm.',
              )
          : t(
              '문서를 읽지 못했어요. 다시 시도하거나 직접 입력해 주세요.',
              'Could not read the document. Retry or enter the details manually.',
              '読み取れません。再試行するか手入力してください。',
              '读取失败，请重试或手动填写。',
              'No se pudo leer. Reinténtalo o introduce los datos a mano.',
              'Không đọc được. Hãy thử lại hoặc nhập thủ công.',
            )
  const reset = (next?: File) => {
    active.current?.abort()
    active.current = null
    setFile(next)
    setBusy(false)
    setError(0)
    setAsset(undefined)
    setPayment(undefined)
    setEncoded('')
    setExpanded(false)
  }
  async function analyze() {
    if (!file || !encoded || active.current) return
    const controller = new AbortController()
    active.current = controller
    setError(0)
    setBusy(true)
    try {
      const response = await fetch('/api/document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: receipt ? 'receipt' : 'asset', file: encoded, consent: true }),
        signal: controller.signal,
      })
      if (!response.ok) {
        if (!controller.signal.aborted) setError(response.status)
        return
      }
      const result: { asset?: ScannedAsset; receipt?: ScannedReceipt } = await response.json()
      if (controller.signal.aborted) return
      if (receipt && result.receipt) setPayment(result.receipt)
      else if (!receipt && result.asset) setAsset(result.asset)
      else setError(422)
    } catch {
      if (!controller.signal.aborted) setError(503)
    } finally {
      if (active.current === controller) {
        active.current = null
        setBusy(false)
      }
    }
  }
  function accept() {
    if (receipt && payment) props.onReceipt(payment)
    else if (!receipt && asset) props.onAsset(assetDraft(asset))
    else return
    if (panel.current) panel.current.open = false
    reset()
  }
  const take = t('사진 찍기', 'Take photo', '撮影する', '拍照', 'Tomar foto', 'Chụp ảnh')
  const browse = t('사진·PDF 선택', 'Photo or PDF', '写真・PDF', '照片或PDF', 'Foto o PDF', 'Ảnh hoặc PDF')
  const clear = t('다시 선택', 'Choose again', '選び直す', '重新选择', 'Cambiar', 'Chọn lại')
  const ready = asset || payment
  const rows = [
    [t('제품명', 'Product', '製品名', '产品', 'Producto', 'Sản phẩm'), asset?.name],
    [t('모델·품번', 'Model / code', '型番・品番', '型号', 'Modelo / código', 'Mẫu / mã'), asset?.code],
    [
      t('결제액', 'Paid', '支払額', '实付金额', 'Pagado', 'Đã trả'),
      payment && amount(payment.amount, payment.currency, lang),
    ],
    [t('업체', 'Company', '会社', '商家', 'Empresa', 'Đơn vị'), asset?.provider ?? payment?.provider],
    [t('공간', 'Room', '場所', '房间', 'Estancia', 'Phòng'), asset?.room],
    [t('구매일', 'Purchase date', '購入日', '购买日期', 'Fecha de compra', 'Ngày mua'), asset?.purchased],
    [t('결제일', 'Payment date', '支払日', '付款日期', 'Fecha de pago', 'Ngày thanh toán'), payment?.date],
    [
      t('보증 만료일', 'Warranty ends', '保証期限', '保修截止日', 'Fin de garantía', 'Hết bảo hành'),
      asset?.warranty,
    ],
  ]
  return (
    <details
      className="docScan"
      ref={panel}
      onToggle={(ev) => {
        if (!ev.currentTarget.open) reset()
      }}
    >
      <summary>
        <FileScan aria-hidden size={18} />
        <span>{title}</span>
        <ChevronDown aria-hidden size={17} />
      </summary>
      <div className="docFields">
        {!file ? (
          <>
            <p>
              {t(
                '이름·주소·카드 번호를 먼저 가려 주세요. PDF는 5쪽, 3 MB까지 가능해요.',
                'Hide names, addresses and card numbers first. PDF limit is 5 pages and 3 MB.',
                '氏名、住所、カード番号を隠してください。PDFは5ページ、3 MBまで。',
                '请先遮盖姓名、地址和卡号。PDF最多5页、3 MB。',
                'Oculta nombres, direcciones y números de tarjeta. PDF de hasta 5 páginas y 3 MB.',
                'Che tên, địa chỉ và số thẻ trước. PDF tối đa 5 trang và 3 MB.',
              )}
            </p>
            <div className="docPick">
              <button type="button" onClick={() => camera.current?.click()}>
                <Camera size={17} aria-hidden />
                {take}
              </button>
              <button type="button" onClick={() => filePicker.current?.click()}>
                <Files size={17} aria-hidden />
                {browse}
              </button>
            </div>
            <input
              ref={camera}
              type="file"
              hidden
              aria-label={take}
              capture="environment"
              accept="image/*"
              onChange={(ev) => reset(ev.target.files?.[0])}
            />
            <input
              ref={filePicker}
              type="file"
              hidden
              aria-label={browse}
              accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
              onChange={(ev) => reset(ev.target.files?.[0])}
            />
          </>
        ) : (
          <>
            <div className="docName">
              <span>{file.name}</span>
              <button type="button" onClick={() => reset()}>
                <X size={16} aria-hidden />
                {busy ? t('취소', 'Cancel', 'キャンセル', '取消', 'Cancelar', 'Hủy') : clear}
              </button>
            </div>
            {encoded.startsWith('data:image/jpeg') && (
              <button
                type="button"
                className="docPreview"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                <img
                  src={encoded}
                  alt={t('원본 사진', 'Source photo', '元の写真', '原始照片', 'Foto original', 'Ảnh gốc')}
                />
              </button>
            )}
            {ready ? (
              <>
                <dl aria-live="polite">
                  {rows.map(([label, v]) =>
                    v ? (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{v}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                <p>
                  {receipt
                    ? t(
                        '원본과 금액·통화를 대조해 주세요. 문서의 진위는 확인할 수 없어요.',
                        'Check the amount and currency against the original. This scan cannot verify authenticity.',
                        '原本と金額・通貨を照合してください。真偽の確認はできません。',
                        '请核对原件的实付金额和币种，扫描无法验证真伪。',
                        'Comprueba el importe y la divisa con el original. No se verifica la autenticidad.',
                        'Đối chiếu số tiền và loại tiền với bản gốc. Bản quét không xác minh tính xác thực.',
                      )
                    : t(
                        '다음 화면에서 읽은 내용을 확인하고 수정한 뒤 저장하세요.',
                        'Review and edit these fields on the next screen before saving.',
                        '次の画面で内容を確認・修正して保存してください。',
                        '请在下一页核对和修改后再保存。',
                        'Revisa y corrige los datos en la siguiente pantalla antes de guardar.',
                        'Kiểm tra và sửa nội dung ở màn hình tiếp theo trước khi lưu.',
                      )}
                </p>
                <button type="button" className="btn slim" onClick={accept}>
                  <Check size={18} aria-hidden />
                  {receipt
                    ? t(
                        '원본과 같아요. 금액 사용하기',
                        'Matches the original. Use amount',
                        '原本と一致。金額を使う',
                        '与原件一致，使用金额',
                        'Coincide. Usar importe',
                        'Khớp với bản gốc. Dùng số tiền',
                      )
                    : t(
                        '등록 화면에 채우기',
                        'Fill in the form',
                        '登録画面に反映',
                        '自动填写表单',
                        'Rellenar formulario',
                        'Điền vào mẫu',
                      )}
                </button>
              </>
            ) : (
              <>
                <p>
                  {t(
                    '동의하면 파일 전체를 OpenAI로 보내 분석합니다. 방로그 기록에는 원본이 저장되지 않아요.',
                    'With your consent, the entire file goes to OpenAI for analysis. Banglog does not save it in your records.',
                    '同意するとファイル全体をOpenAIに送信し解析します。記録に原本は保存されません。',
                    '同意后将发送完整文件给OpenAI分析。原件不会保存在应用记录中。',
                    'Si aceptas, se enviará todo el archivo a OpenAI para su análisis. No se guarda el original en tu historial.',
                    'Nếu bạn đồng ý, toàn bộ tệp sẽ được gửi tới OpenAI để phân tích. Hồ sơ không lưu bản gốc.',
                  )}
                </p>
                {!!error && <p role="alert">{message}</p>}
                <button
                  type="button"
                  className="btn slim"
                  disabled={busy || !encoded}
                  onClick={analyze}
                  aria-busy={busy}
                >
                  {busy
                    ? t('읽는 중…', 'Reading…', '読み取り中…', '读取中…', 'Leyendo…', 'Đang đọc…')
                    : t(
                        '동의하고 문서 읽기',
                        'Agree and scan',
                        '同意して読み取る',
                        '同意并扫描',
                        'Aceptar y escanear',
                        'Đồng ý và quét',
                      )}
                </button>
              </>
            )}
          </>
        )}
      </div>
    </details>
  )
}
