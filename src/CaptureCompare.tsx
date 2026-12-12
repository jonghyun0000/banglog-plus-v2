import { useState } from 'react'
import { ScanLine } from 'lucide-react'
import { useLocale } from './locale'
import { compareFrames, gridH, gridW, luminance } from './CaptureMath'

// Match the crop rendered by .sliderPhotos. Source pixels never leave this tab.
async function grid(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  const context = document.createElement('canvas')
  context.width = gridW
  context.height = gridH
  const c = context.getContext('2d', { willReadFrequently: true })
  if (!c) throw Error('canvas')
  const scale = Math.max(gridW / image.naturalWidth, gridH / image.naturalHeight)
  const w = image.naturalWidth * scale,
    h = image.naturalHeight * scale
  c.drawImage(image, (gridW - w) / 2, (gridH - h) / 2, w, h)
  return {
    pixels: luminance(c.getImageData(0, 0, gridW, gridH).data),
    ratio: image.naturalWidth / image.naturalHeight,
  }
}
async function changes(first: string, second: string) {
  const [a, b] = await Promise.all([grid(first), grid(second)])
  if (Math.abs(a.ratio / b.ratio - 1) > 0.12) return null
  const result = compareFrames(a.pixels, b.pixels)
  if (!result) return null
  const canvas = document.createElement('canvas')
  canvas.width = gridW
  canvas.height = gridH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('canvas')
  ctx.fillStyle = 'rgba(251,94,12,.63)'
  result.highlighted.forEach((v, i) => {
    if (v) ctx.fillRect(i % gridW, Math.floor(i / gridW), 1, 1)
  })
  return { url: canvas.toDataURL('image/png'), any: result.highlighted.includes(1) }
}

export function CompareHighlight({ before, after }: { before: string; after: string }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Awaited<ReturnType<typeof changes>>>()
  async function process() {
    if (result !== undefined) return setResult(undefined)
    setBusy(true)
    try {
      setResult(await changes(before, after))
    } catch {
      setResult(null)
    } finally {
      setBusy(false)
    }
  }
  const label = t(
    '같은 구도에서 변화 표시',
    'Align and highlight changes',
    '位置合わせと変化表示',
    '对齐并标出变化',
    'Alinear y destacar cambios',
    'Căn chỉnh và hiện thay đổi',
  )
  return (
    <div className="noPrint">
      <div className="capAlignActions">
        <button
          type="button"
          disabled={busy}
          className="tiny"
          aria-pressed={result !== undefined}
          onClick={() => void process()}
        >
          <ScanLine size={15} />
          {label}
        </button>
      </div>
      {result?.any && (
        <div className="capDiffView">
          <img src={before} alt={label} />
          <img src={result.url} alt="" />
        </div>
      )}
      {result !== undefined && (
        <small role="status">
          {!result
            ? t(
                '구도나 밝기가 달라 비교가 어려워요. 직접 비교해 주세요.',
                'Insufficient matching detail. Check the photos manually.',
                '構図や明るさが異なるため、写真を直接比較してください。',
                '角度、亮度或细节不匹配，请手动对比。',
                'No coinciden suficientes detalles. Compara las fotos manualmente.',
                'Không đủ chi tiết trùng khớp. Hãy so sánh thủ công.',
              )
            : result.any
              ? t(
                  '처음 사진에 밝기가 바뀐 부분을 주황색으로 표시했어요. 조명·그림자도 영향을 줘요. 손상 확대 여부는 직접 확인하세요.',
                  'Orange shows brightness changes on the first photo. Lighting and shadows can also cause changes. Verify the actual damage.',
                  '最初の写真で明るさが変わった部分を橙色で示します。光や影の影響もあるため、損傷の変化は実際に確認してください。',
                  '橙色标出原图中亮度发生变化的区域，也会受光影影响。请核实实际损伤。',
                  'En naranja se marcan cambios de luminosidad en la foto inicial. La luz y las sombras también influyen. Verifica el daño real.',
                  'Màu cam đánh dấu nơi độ sáng thay đổi trên ảnh đầu. Ánh sáng và bóng cũng ảnh hưởng. Hãy kiểm tra hư hỏng thực tế.',
                )
              : t(
                  '비교 영역에서 큰 밝기 차이를 찾지 못했어요. 현장 상태를 확인해 주세요.',
                  'No large brightness differences found. Verify conditions in person.',
                  '大きな明るさの変化は検出されませんでした。実際の状態を確認してください。',
                  '未发现明显亮度差异，请核实实际情况。',
                  'No se detectaron grandes cambios de luminosidad. Verifica el estado real.',
                  'Không phát hiện thay đổi độ sáng lớn. Kiểm tra tình trạng thực tế.',
                )}
        </small>
      )}
    </div>
  )
}
