import { useState, useRef } from 'react'
import { CompareHighlight } from './CaptureCompare'
import { CameraCapture } from './CameraCapture'
import { asset } from './standalone'
import { ImagePlus, Columns2, Camera } from 'lucide-react'
import { prepare, type Entry } from './state'
import { useLocale } from './locale'

export function Tracking({ e, change }: { e: Entry; change: (data: Partial<Entry>) => void }) {
  const { t, imageError } = useLocale()
  const [position, setPosition] = useState(50),
    [error, setError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [camera, openCamera] = useState(false)
  const [revision, newRevision] = useState(0)
  const compare = !!e.afterPhoto
  async function choose(file: File) {
    openCamera(false)
    try {
      const image = await prepare(file)
      change({ afterPhoto: image })
      newRevision((n) => n + 1)
      setError(false)
      setPosition(50)
    } catch {
      setError(true)
    }
  }
  const water = e.kind === 'leak' || e.kind === 'moisture' || (e.kind === 'wallpaper' && e.answer === 1)
  if (!e.image) return null
  return (
    <section className="panel followup">
      <h3>
        <Columns2 size={19} />{' '}
        {water
          ? t(
              '얼룩의 변화 비교',
              'Compare the stain over time',
              'シミの変化を比較',
              '对比水渍变化',
              'Comparar la evolución de la mancha',
              'So sánh vết ố theo thời gian',
            )
          : t(
              '수리 전후 비교',
              'Before and after repair',
              '修理前後を比較',
              '对比维修前后',
              'Antes y después de la reparación',
              'So sánh trước và sau khi sửa',
            )}
      </h3>
      <p>
        {water
          ? t(
              '안전한 곳에서 같은 구도로 찍은 사진이 있다면 얼룩의 경계를 나란히 확인하세요.',
              'If you have two photos taken safely from the same angle, compare the edges of the stain.',
              '安全な場所から同じ構図で撮った写真があれば、シミの輪郭を見比べましょう。',
              '如果已有从安全位置以相同角度拍摄的照片，可以对比水渍边缘。',
              'Si tienes fotos tomadas sin riesgo desde el mismo ángulo, compara los bordes de la mancha.',
              'Nếu có ảnh chụp từ nơi an toàn ở cùng góc độ, hãy so sánh viền vết ố.',
            )
          : t(
              '나중에 같은 각도에서 찍은 사진을 더하면 처음 모습과 비교할 수 있어요.',
              'Add a later photo taken from the same angle to compare it with the original.',
              '後から同じ角度で撮った写真を追加すると、最初の状態と比較できます。',
              '添加稍后从相同角度拍摄的照片，与最初的状态对比。',
              'Añade una foto posterior tomada desde el mismo ángulo para compararla con la original.',
              'Thêm ảnh chụp sau ở cùng góc độ để so sánh với ảnh ban đầu.',
            )}
      </p>
      {compare && (
        <>
          <div className="sliderPhotos">
            <img
              src={asset(e.image)}
              alt={t(
                '처음 사진',
                'Original photo',
                '最初の写真',
                '最初的照片',
                'Foto inicial',
                'Ảnh ban đầu',
              )}
            />
            <img
              src={e.afterPhoto}
              alt={t(
                '나중 사진',
                'Later photo',
                '後から撮った写真',
                '后拍的照片',
                'Foto posterior',
                'Ảnh chụp sau',
              )}
              style={{ clipPath: 'inset(0 0 0 ' + position + '%)' }}
            />
            <span style={{ left: position + '%' }} />
            <b>{t('처음', 'Before', '最初', '之前', 'Antes', 'Trước')}</b>
            <b>{t('나중', 'After', 'その後', '之后', 'Después', 'Sau')}</b>
          </div>
          <input
            type="range"
            aria-label={t(
              '처음 사진과 나중 사진 비교선',
              'Before and after comparison slider',
              '前後の写真を比較するスライダー',
              '前后照片对比滑块',
              'Deslizador para comparar las fotos',
              'Thanh trượt so sánh ảnh trước và sau',
            )}
            min={0}
            max={100}
            value={position}
            onChange={(event) => setPosition(Number(event.target.value))}
          />
          <small>
            {' '}
            {t(
              '비교선을 움직여 보세요. 사진의 거리나 각도가 다르면 크기도 다르게 보여요.',
              'Drag the divider. Different angles or distances can make the size look different.',
              '境界線を動かして比較できます。撮影距離や角度が違うと、大きさが違って見えます。',
              '拖动分隔线进行对比。拍摄距离或角度不同，大小看起来也会不同。',
              'Mueve la línea divisoria. El ángulo o la distancia pueden cambiar el tamaño aparente.',
              'Kéo vạch để so sánh. Góc chụp và khoảng cách khác nhau có thể làm kích thước trông khác đi.',
            )}
          </small>
          <CompareHighlight key={revision} before={asset(e.image)} after={e.afterPhoto!} />
        </>
      )}
      {camera && (
        <CameraCapture
          close={() => openCamera(false)}
          onFile={(file) => void choose(file)}
          pick={() => {
            openCamera(false)
            input.current?.click()
          }}
          alignPhoto={asset(e.image)}
        />
      )}
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*"
        aria-label={t(
          '변화 비교용 사진',
          'Comparison photo',
          '比較用の写真',
          '对比照片',
          'Foto para comparar',
          'Ảnh để so sánh',
        )}
        onChange={async (ev) => {
          const file = ev.target.files?.[0]
          ev.target.value = ''
          if (file) await choose(file)
        }}
      />
      <div className="row noPrint">
        <button type="button" className="link blue" onClick={() => openCamera(true)}>
          <Camera size={17} />
          {t(
            '같은 구도로 촬영',
            'Match framing',
            '同じ構図で撮影',
            '按原构图拍照',
            'Repetir encuadre',
            'Chụp cùng góc',
          )}
        </button>
        <button className="link blue" onClick={() => input.current?.click()}>
          <ImagePlus size={17} />
          {compare
            ? t(
                '비교 사진 변경',
                'Replace comparison photo',
                '比較写真を変更',
                '更换对比照片',
                'Cambiar foto de comparación',
                'Đổi ảnh so sánh',
              )
            : t(
                '비교 사진 추가',
                'Add a comparison photo',
                '比較写真を追加',
                '添加对比照片',
                'Añadir foto para comparar',
                'Thêm ảnh so sánh',
              )}
        </button>
        {compare && (
          <button className="link" onClick={() => change({ afterPhoto: undefined })}>
            {t(
              '비교에서 빼기',
              'Remove photo',
              '比較から外す',
              '移除对比照片',
              'Quitar foto',
              'Bỏ ảnh so sánh',
            )}
          </button>
        )}
      </div>
      {error && (
        <p className="warning" role="alert">
          {imageError}
        </p>
      )}
      <small>
        {' '}
        {t(
          '추가 사진은 AI로 전송하지 않아요. 보관하려면 기록 저장에서 사진 보관을 선택하세요.',
          'The comparison photo is not sent to AI. To keep it, include photos when saving the report.',
          '比較写真はAIに送信しません。残すには、記録を保存するときに写真の保存を選んでください。',
          '对比照片不会发送给AI。如需保留，请在保存记录时选择保留照片。',
          'La foto de comparación no se envía a la IA. Para conservarla, incluye las fotos al guardar el informe.',
          'Ảnh so sánh không được gửi cho AI. Để giữ ảnh, hãy chọn lưu kèm ảnh khi lưu hồ sơ.',
        )}
      </small>
    </section>
  )
}
