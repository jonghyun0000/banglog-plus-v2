import { useState, useRef, type ReactNode } from 'react'
import { Check, Image as ImageIcon, Palette, RotateCcw, Ruler, ShieldCheck } from 'lucide-react'
import { clamp, rectangle, scaleEstimate, type XY } from './CaptureMath'
import { useLocale } from './locale'
import { wallpapers } from './pricing'
import { asset } from './standalone'
import type { Entry } from './state'
import { displayLength, metricLength } from './units'
export { CaptureInput } from './CaptureInput'

function PointCanvas({
  src,
  label,
  children,
  onPoint,
  onLoad,
}: {
  src: string
  label: string
  children: ReactNode
  onPoint: (pos: XY) => void
  onLoad?: (image: HTMLImageElement) => void
}) {
  const [cursor, setCursor] = useState<XY>()
  return (
    <button
      type="button"
      className="capCanvas"
      aria-label={label}
      onKeyDown={(ev) => {
        const delta = ev.shiftKey ? 0.05 : 0.01
        const move: Record<string, XY> = {
          ArrowRight: { x: delta, y: 0 },
          ArrowLeft: { x: -delta, y: 0 },
          ArrowUp: { x: 0, y: -delta },
          ArrowDown: { x: 0, y: delta },
        }
        if (!Object.hasOwn(move, ev.key)) return
        ev.preventDefault()
        setCursor({
          x: clamp((cursor?.x ?? 0.5) + move[ev.key].x),
          y: clamp((cursor?.y ?? 0.5) + move[ev.key].y),
        })
      }}
      onClick={(ev) => {
        const r = ev.currentTarget.getBoundingClientRect()
        if (!r.width || !r.height) return
        const point = ev.detail
          ? { x: clamp((ev.clientX - r.left) / r.width), y: clamp((ev.clientY - r.top) / r.height) }
          : (cursor ?? { x: 0.5, y: 0.5 })
        onPoint(point)
        if (ev.detail) setCursor(undefined)
      }}
    >
      <img src={src} alt="" onLoad={(ev) => onLoad?.(ev.currentTarget)} />
      {children}
      {cursor && (
        <span className="capCursor" style={{ left: cursor.x * 100 + '%', top: cursor.y * 100 + '%' }} />
      )}
    </button>
  )
}

function regionStyle(box: ReturnType<typeof rectangle>) {
  return {
    left: box.x * 100 + '%',
    top: box.y * 100 + '%',
    width: box.w * 100 + '%',
    height: box.h * 100 + '%',
  }
}
function Dots({ points }: { points: XY[] }) {
  return (
    <>
      {points.map(({ x, y }, i) => (
        <i
          className="capPoint"
          key={i}
          style={{ left: x * 100 + '%', top: y * 100 + '%', background: i > 1 ? '#b44702' : undefined }}
        >
          {i + 1}
        </i>
      ))}
    </>
  )
}
type FaceDetectorAPI = new () => {
  detect(source: HTMLImageElement): Promise<{ boundingBox: DOMRectReadOnly }[]>
}
const detector = (globalThis as typeof globalThis & { FaceDetector?: FaceDetectorAPI }).FaceDetector
function redact(image: HTMLImageElement, a: XY, b: XY, extras: [XY, XY][] = []) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.naturalWidth),
    h = (canvas.height = image.naturalHeight)
  const ctx = canvas.getContext('2d')
  if (!ctx || !w || !h) return
  ctx.drawImage(image, 0, 0)
  ctx.fillStyle = '#142236'
  const boxes: [XY, XY][] = [[a, b], ...extras]
  for (const [first, last] of boxes) {
    const r = rectangle(first, last)
    ctx.fillRect(
      Math.floor(r.x * w) - 1,
      Math.floor(r.y * h) - 1,
      Math.ceil(r.w * w) + 3,
      Math.ceil(r.h * h) + 3,
    )
  }
  for (const quality of [0.91, 0.8, 0.65, 0.5, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (url.startsWith('data:image/jpeg;base64,') && url.length <= 2_150_000) return url
  }
}

export function MaskPhoto({
  src,
  onChange,
  detail = false,
}: {
  src: string
  onChange: (url: string) => void
  detail?: boolean
}) {
  const { t, imageError } = useLocale()
  const [points, set] = useState<XY[]>([])
  const [error, fail] = useState(false)
  const [detecting, detect] = useState(false)
  const [manual, checkManually] = useState(false)
  const ref = useRef<HTMLImageElement | null>(null)
  const valid =
    points.length === 2 &&
    Math.abs(points[0].x - points[1].x) > 0.008 &&
    Math.abs(points[0].y - points[1].y) > 0.008
  const title = detail
    ? t(
        '상세 사진 개인정보 가리기',
        'Mask close-up details',
        '接写の個人情報を隠す',
        '遮挡特写隐私',
        'Ocultar datos en primer plano',
        'Che chi tiết riêng tư trên ảnh cận cảnh',
      )
    : t(
        '개인정보 가리기',
        'Hide private details',
        '個人情報を隠す',
        '遮挡隐私',
        'Ocultar datos privados',
        'Che thông tin riêng tư',
      )
  if (!src) return null
  return (
    <details className="capDetails noPrint">
      <summary>
        <ShieldCheck size={17} />
        {title}
      </summary>
      <div className="capBody">
        <small>
          {t(
            '가릴 곳의 두 대각선 모서리를 차례로 누르고 적용하세요. 적용하면 되돌릴 수 없어요.',
            'Tap opposite corners, then apply. The mask is permanent on this copy.',
            '隠す部分の対角の2点を選んで適用します。適用は取り消せません。',
            '依次点击区域的两个对角，再应用。应用后无法撤销。',
            'Marca dos esquinas opuestas y aplica. No se puede deshacer en esta copia.',
            'Chọn hai góc đối diện rồi áp dụng. Không thể hoàn tác trên bản sao này.',
          )}
        </small>
        {detector && (
          <button
            type="button"
            className="link blue"
            disabled={detecting}
            onClick={async () => {
              const img = ref.current
              if (!img) return
              detect(true)
              try {
                const faces = await new detector().detect(img)
                if (img.src !== src || img !== ref.current) return
                const boxes = faces.map(({ boundingBox: b }): [XY, XY] => [
                  {
                    x: clamp((b.x - b.width * 0.18) / img.naturalWidth),
                    y: clamp((b.y - b.height * 0.18) / img.naturalHeight),
                  },
                  {
                    x: clamp((b.x + b.width * 1.18) / img.naturalWidth),
                    y: clamp((b.y + b.height * 1.18) / img.naturalHeight),
                  },
                ])
                if (boxes.length) {
                  const [[a, b], ...more] = boxes
                  const masked = redact(img, a, b, more)
                  if (masked) onChange(masked)
                }
              } catch {
                fail(true)
              } finally {
                detect(false)
                checkManually(true)
              }
            }}
          >
            {t(
              '기기에서 감지한 얼굴 가리기',
              'Mask detected faces on device',
              '端末で検出した顔を隠す',
              '遮挡设备检测到的人脸',
              'Ocultar rostros detectados en el dispositivo',
              'Che khuôn mặt phát hiện trên thiết bị',
            )}
          </button>
        )}
        {manual && (
          <small role="status">
            {t(
              '얼굴이 누락될 수 있어요. 전송 전 직접 확인하세요.',
              'Some faces may be missed. Check before sending.',
              '検出漏れがあります。送信前に確認してください。',
              '可能遗漏人脸，请在发送前检查。',
              'Puede haber caras sin detectar. Revisa antes de enviar.',
              'Có thể bỏ sót khuôn mặt. Kiểm tra trước khi gửi.',
            )}
          </small>
        )}
        <PointCanvas
          src={src}
          label={title}
          onLoad={(img) => {
            ref.current = img
            set([])
          }}
          onPoint={(p) => {
            set(points.length === 1 ? [...points, p] : [p])
            fail(false)
          }}
        >
          {valid && <i className="capMask" style={regionStyle(rectangle(points[0], points[1]))} />}
          <Dots points={points} />
        </PointCanvas>
        <div className="capRow">
          <button
            className="tiny"
            type="button"
            disabled={!valid}
            onClick={() => {
              try {
                const jpg =
                  ref.current && ref.current.src === src && redact(ref.current, points[0], points[1])
                if (!jpg) return fail(true)
                set([])
                onChange(jpg)
              } catch {
                fail(true)
              }
            }}
          >
            <Check size={14} />
            {t('가림 적용', 'Apply mask', '適用する', '应用遮挡', 'Aplicar máscara', 'Áp dụng')}
          </button>
          <button type="button" className="tiny" disabled={!points.length} onClick={() => set([])}>
            <RotateCcw size={14} />
            {t('다시 선택', 'Reselect', '選び直す', '重新选择', 'Volver a elegir', 'Chọn lại')}
          </button>
        </div>
        {error && <small role="alert">{imageError}</small>}
      </div>
    </details>
  )
}

type PreviewProps = { e: Entry; change: (patch: Partial<Entry>) => void }
export function CapturePreview({ e, change }: PreviewProps) {
  if (
    !e.image ||
    e.kind !== 'wallpaper' ||
    e.answer !== 0 ||
    e.diagnosis?.urgent ||
    (e.diagnosis && e.diagnosis.condition !== 'clear')
  )
    return null
  return (
    <SurfacePreview
      key={e.id + '-' + (e.units ?? '') + '-' + (e.selected ?? '') + '-' + (e.hex ?? '')}
      e={e}
      change={change}
    />
  )
}
// Sample the perimeter rather than the torn center. Never use this illustrative tint as a product match.
function edgeTint(image: HTMLImageElement, box: number[]) {
  const [x, y, w, h] = box.map((n) => n / 100)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) return
  context.drawImage(image, 0, 0, 64, 64)
  const { data } = context.getImageData(0, 0, 64, 64)
  const values: number[][] = [[], [], []]
  for (let i = 0; i <= 16; i++) {
    const dx = x + (w * i) / 16,
      dy = y + (h * i) / 16
    for (const [u, v] of [
      [dx, y - 0.03],
      [dx, y + h + 0.03],
      [x - 0.03, dy],
      [x + w + 0.03, dy],
    ]) {
      if (u < 0 || v < 0 || u >= 1 || v >= 1) continue
      const offset = (Math.floor(v * 64) * 64 + Math.floor(u * 64)) * 4
      values.forEach((channel, c) => channel.push(data[offset + c]))
    }
  }
  if (values[0].length < 10) return
  return (
    '#' +
    values
      .map((channel) => {
        channel.sort((a, b) => a - b)
        return channel[Math.floor(channel.length / 2)].toString(16).padStart(2, '0')
      })
      .join('')
  )
}
function SurfacePreview({ e, change }: PreviewProps) {
  const { country, t, lang } = useLocale()
  const imperial = country === 'US' && e.units !== 'metric'
  const [measure, mode] = useState(false)
  const [points, set] = useState<XY[]>([])
  const [ratio, aspect] = useState(1)
  const [known, reference] = useState('')
  const [texture, pattern] = useState(1)
  const [tint, color] = useState<string>()
  const [original, showOriginal] = useState(false)
  const [done, saved] = useState(false)
  const [autoTint, setAutoTint] = useState<string>()
  const selected = wallpapers.find((p) => p.id === e.selected)?.hex || e.hex || autoTint || '#e7d7c3'
  const base = e.diagnosis?.box ?? [30, 30, 40, 40]
  const box =
    points.length === 2
      ? rectangle(points[0], points[1])
      : { x: base[0] / 100, y: base[1] / 100, w: base[2] / 100, h: base[3] / 100 }
  const target = scaleEstimate(points, ratio, metricLength(Number(known), 'cm', imperial))
  const unit = imperial ? 'in' : 'cm'
  const estimate = target
    ? displayLength(target, 'cm', imperial).toLocaleString(lang, { maximumFractionDigits: 1 }) + ' ' + unit
    : null
  const title = t(
    '사진 위에 벽지 미리보기',
    'Preview wallpaper on photo',
    '写真で壁紙を試す',
    '在照片中预览墙纸',
    'Probar papel en la foto',
    'Thử giấy dán trên ảnh',
  )
  const measureLabel = t(
    '길이 추정',
    'Estimate length',
    '長さを推定',
    '估算长度',
    'Estimar longitud',
    'Ước tính độ dài',
  )
  const instructions = t(
    '사진에서 바꿀 곳의 대각선 모서리 두 곳을 누르세요. 색감과 무늬는 시뮬레이션이에요.',
    'Tap opposite corners to change the area. Color and texture are simulated.',
    '変更する範囲の対角2点を選択してください。色と柄はイメージです。',
    '点选区域的两个对角。颜色和纹理为模拟效果。',
    'Toca esquinas opuestas. El color y la textura son simulaciones.',
    'Chọn hai góc đối diện. Màu và họa tiết chỉ là mô phỏng.',
  )
  const guide = t(
    '정면 사진에서 손상과 같은 평면에 있는 물체의 실제 길이를 입력하세요.',
    'Enter the real length of a reference object on the same flat surface in a front-facing photo.',
    '正面写真で破損と同じ平面上にある物の実際の長さを入力してください。',
    '输入正面照中与破损同平面的参照物实际长度。',
    'En una foto frontal, introduce la longitud real de un objeto en el mismo plano que el daño.',
    'Ở ảnh chụp chính diện, nhập chiều dài thật của vật cùng mặt phẳng với chỗ hỏng.',
  )
  const step =
    points.length < 2
      ? t(
          '① ② 기준 물체의 양 끝을 누르세요.',
          '① ② Tap the ends of the reference.',
          '① ② 基準の両端をタップ。',
          '① ② 点击参照物两端。',
          '① ② Toca los extremos del objeto.',
          '① ② Chọn hai đầu vật chuẩn.',
        )
      : points.length < 4
        ? t(
            '③ ④ 손상된 곳의 양 끝을 누르세요.',
            '③ ④ Tap the ends of the damage.',
            '③ ④ 破損の両端をタップ。',
            '③ ④ 点击破损处两端。',
            '③ ④ Toca los extremos del daño.',
            '③ ④ Chọn hai đầu chỗ hỏng.',
          )
        : null
  return (
    <details className="panel capDetails capSurface noPrint">
      <summary>
        <Palette size={18} />
        {title} · {measureLabel}
      </summary>
      <div className="capBody">
        <div className="capRow">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              className="tiny"
              aria-pressed={measure === v}
              onClick={() => {
                mode(v)
                set([])
                saved(false)
                showOriginal(false)
              }}
            >
              {v ? <Ruler size={14} /> : <ImageIcon size={14} />}
              {v
                ? measureLabel
                : t('시공 예시', 'Preview', 'プレビュー', '预览', 'Vista previa', 'Xem trước')}
            </button>
          ))}
        </div>
        {measure ? (
          <>
            <small>{guide}</small>
            <label className="capKnown">
              {t(
                '기준 길이',
                'Reference length',
                '基準の長さ',
                '参照长度',
                'Longitud de referencia',
                'Độ dài chuẩn',
              )}
              <input
                key={unit}
                type="number"
                step="any"
                inputMode="decimal"
                min={0.01}
                max={imperial ? 118 : 300}
                value={known}
                onChange={(ev) => {
                  reference(ev.target.value)
                  saved(false)
                }}
              />{' '}
              {unit}
            </label>
            {step && <b role="status">{step}</b>}
          </>
        ) : (
          <small>{instructions}</small>
        )}
        <PointCanvas
          src={asset(e.image!)}
          label={measure ? measureLabel : title}
          onLoad={(img) => {
            aspect(img.naturalWidth / img.naturalHeight)
            try {
              setAutoTint(edgeTint(img, base))
            } catch {
              setAutoTint(undefined)
            }
          }}
          onPoint={(point) => {
            set(points.length === (measure ? 4 : 2) ? [point] : [...points, point])
            showOriginal(false)
            saved(false)
          }}
        >
          {measure ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="capLines" aria-hidden="true">
              {[0, 2].map(
                (i) =>
                  points[i + 1] && (
                    <line
                      key={i}
                      x1={points[i].x * 100}
                      y1={points[i].y * 100}
                      x2={points[i + 1].x * 100}
                      y2={points[i + 1].y * 100}
                      stroke={i ? '#ff7b30' : '#2464ed'}
                      strokeWidth={3}
                      vectorEffect="non-scaling-stroke"
                    />
                  ),
              )}
            </svg>
          ) : (
            !original &&
            points.length !== 1 && (
              <i
                className={'capMask capFinish capPattern' + texture}
                style={{ ...regionStyle(box), backgroundColor: tint || selected }}
              />
            )
          )}
          {!original && (measure || points.length === 1) && <Dots points={points} />}
        </PointCanvas>
        {!measure && (
          <>
            <div className="capRow">
              {[...new Set([selected, '#f3efe4', '#ccbbac', '#b2c0b6', '#92a7c3', '#808791'])].map((v) => (
                <button
                  key={v}
                  title={v}
                  aria-label={v}
                  type="button"
                  aria-pressed={(tint || selected) === v}
                  className="capTint"
                  style={{ backgroundColor: v }}
                  onClick={() => {
                    color(v)
                    showOriginal(false)
                  }}
                />
              ))}
            </div>
            <div className="capRow">
              {[
                t('무지', 'Plain', '無地', '纯色', 'Liso', 'Trơn'),
                t('직물', 'Woven', '布調', '织物', 'Tejido', 'Vân vải'),
                t('줄무늬', 'Stripes', 'ストライプ', '条纹', 'Rayas', 'Sọc'),
              ].map((v, i) => (
                <button
                  type="button"
                  key={v}
                  className="tiny"
                  aria-pressed={texture === i}
                  onClick={() => {
                    pattern(i)
                    showOriginal(false)
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="capRow">
          {measure ? (
            <>
              {estimate && <strong>≈ {estimate}</strong>}
              <button
                type="button"
                className="tiny"
                disabled={!target || done}
                onClick={() => {
                  if (target) {
                    change({
                      measured: false,
                      measuredScope: undefined,
                      size: { ...e.size, damageCm: target },
                    })
                    saved(true)
                  }
                }}
              >
                {done ? <Check size={14} /> : null}
                {done
                  ? t('반영됨', 'Applied', '反映済み', '已应用', 'Aplicado', 'Đã áp dụng')
                  : t(
                      '예산 계산에 반영',
                      'Use in calculator',
                      '試算に反映',
                      '用于估算',
                      'Usar al calcular',
                      'Dùng để tính',
                    )}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="tiny"
              aria-pressed={original}
              onClick={() => showOriginal(!original)}
            >
              {t('원본 보기', 'Original', '元の画像', '查看原图', 'Original', 'Ảnh gốc')}
            </button>
          )}
          <button
            type="button"
            className="tiny"
            onClick={() => {
              set([])
              saved(false)
              showOriginal(false)
              color(undefined)
            }}
          >
            <RotateCcw size={14} />
            {t('초기화', 'Reset', 'リセット', '重置', 'Reiniciar', 'Đặt lại')}
          </button>
        </div>
        {measure && (
          <small role="status">
            {points.length === 4 && !estimate
              ? t(
                  '기준 길이와 선택한 간격을 확인하세요. 추정 범위는 1~300cm예요.',
                  'Check length and point spacing. Estimated range is 1–300 cm.',
                  '基準と点の間隔を確認してください。推定範囲は1～300cmです。',
                  '请检查参照长度与点距，范围1到300厘米。',
                  'Revisa la referencia y los puntos. Rango de 1 a 300 cm.',
                  'Kiểm tra chiều dài và khoảng cách các điểm. Phạm vi 1–300 cm.',
                )
              : t(
                  '사진 각도에 따라 오차가 있어요. 구매·견적 전 직접 재세요.',
                  'Perspective can distort the estimate. Measure before ordering or requesting a quote.',
                  '角度で誤差が出ます。購入・見積前に実測してください。',
                  '视角会导致误差，请在购买或询价前实测。',
                  'El ángulo altera la estimación. Mide antes de comprar o pedir presupuesto.',
                  'Góc chụp có thể gây sai số. Đo thực tế trước khi mua hoặc xin báo giá.',
                )}
          </small>
        )}
      </div>
    </details>
  )
}
