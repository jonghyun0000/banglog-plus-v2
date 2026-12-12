import { useRef, useState, useEffect } from 'react'
import { AudioLines, Film, Plus, X } from 'lucide-react'
import { audioShape } from './CaptureMath'
import { useLocale } from './locale'

type Frame = { file: File; url: string; time: number }
type Audio = ReturnType<typeof audioShape>
type Result = { frames: Frame[]; sound?: Audio }
type InputProps = { onPhoto: (file: File) => void; onText: (text: string) => void }
function waitFor(media: HTMLMediaElement, event: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const clean = () => {
      clearTimeout(timer)
      media.removeEventListener(event, finish)
      media.removeEventListener('error', fail)
      signal.removeEventListener('abort', fail)
    }
    const fail = () => {
      clean()
      reject(new Error('media'))
    }
    const finish = () => {
      clean()
      resolve()
    }
    const timer = setTimeout(fail, 7500)
    media.addEventListener(event, finish)
    media.addEventListener('error', fail)
    if (signal.aborted) return fail()
    signal.addEventListener('abort', fail)
  })
}
async function extract(file: File, signal: AbortSignal): Promise<Result> {
  if (!file.size || file.size > 32 * 1024 * 1024) throw Error('size')
  const media = document.createElement('video')
  media.preload = 'auto'
  media.playsInline = true
  media.muted = true
  const url = URL.createObjectURL(file)
  try {
    const ready = waitFor(media, 'loadedmetadata', signal)
    media.src = url
    await ready
    if (!Number.isFinite(media.duration) || media.duration <= 0 || media.duration > 31)
      throw Error('duration')
    const frames: Frame[] = []
    const w = media.videoWidth,
      h = media.videoHeight
    if (w && h) {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 1600 / Math.max(w, h))
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw Error('canvas')
      for (const fraction of [0.12, 0.5, 0.88]) {
        signal.throwIfAborted()
        const seek = waitFor(media, 'seeked', signal)
        media.currentTime = media.duration * fraction
        await seek
        ctx.drawImage(media, 0, 0, canvas.width, canvas.height)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93))
        if (blob)
          frames.push({
            file: new File([blob], 'frame.jpg', { type: 'image/jpeg' }),
            url: canvas.toDataURL('image/jpeg', 0.55),
            time: media.currentTime,
          })
      }
    }
    let sound: Audio | undefined
    signal.throwIfAborted()
    try {
      const context = new OfflineAudioContext(1, 1, 16000)
      const buffer = await context.decodeAudioData(await file.arrayBuffer())
      if (buffer.duration > 31) throw Error('duration')
      sound = audioShape(buffer.getChannelData(0), buffer.sampleRate)
    } catch {
      if (!frames.length) throw Error('audio')
    }
    return { frames, sound }
  } finally {
    media.removeAttribute('src')
    media.load()
    URL.revokeObjectURL(url)
  }
}

export function CaptureInput({ onPhoto, onText }: InputProps) {
  const { t, lang } = useLocale()
  const input = useRef<HTMLInputElement>(null)
  const current = useRef<AbortController | null>(null)
  const [phase, setPhase] = useState<'idle' | 'reading' | 'error' | 'done'>('idle')
  const [result, setResult] = useState<Result>()
  useEffect(() => () => current.current?.abort(), [])
  function clear() {
    current.current?.abort()
    setPhase('idle')
    setResult(undefined)
  }
  async function handle(file: File) {
    clear()
    const token = new AbortController()
    current.current = token
    setPhase('reading')
    try {
      const value = await extract(file, token.signal)
      if (token.signal.aborted) return
      setResult(value)
      setPhase('done')
    } catch {
      if (!token.signal.aborted) setPhase('error')
    }
  }
  const pattern = {
    quiet: t(
      '소리 신호가 약함',
      'Signal too quiet',
      '音が小さすぎます',
      '信号过弱',
      'Señal muy débil',
      'Tín hiệu quá nhỏ',
    ),
    intermittent: t(
      '소리가 간헐적임',
      'Intermittent sound',
      '断続音',
      '声音断续',
      'Sonido intermitente',
      'Âm thanh ngắt quãng',
    ),
    variable: t(
      '소리 크기 변화가 큼',
      'Volume varies',
      '音量に変動あり',
      '音量变化大',
      'Volumen variable',
      'Âm lượng thay đổi',
    ),
    steady: t(
      '소리 크기가 비교적 일정함',
      'Fairly steady volume',
      'ほぼ一定の音量',
      '音量较稳定',
      'Volumen bastante constante',
      'Âm lượng khá ổn định',
    ),
  }
  const sound = result?.sound
  const summary = sound
    ? [
        t('녹음 요약', 'Recording summary', '録音の概要', '录音摘要', 'Resumen del audio', 'Tóm tắt bản ghi'),
        sound.duration.toLocaleString(lang) + ' s',
        pattern[sound.pattern],
        sound.rms === null ? '' : sound.rms + ' dBFS RMS',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  return (
    <details
      className="capDetails capMedia"
      onToggle={(ev) => {
        if (!ev.currentTarget.open) clear()
      }}
    >
      <summary>
        <AudioLines size={17} />
        {t(
          '동영상·소리로 확인',
          'Video or sound',
          '動画・音声で確認',
          '视频或声音',
          'Vídeo o audio',
          'Video hoặc âm thanh',
        )}
      </summary>
      <div className="capBody">
        <small>
          {t(
            '30초·32MB 이하. 이 기기에서 장면과 소리 패턴을 추출해요. 선택한 사진이나 요약만 동의 후 전송해요.',
            'Up to 30 s and 32 MB. Frames and sound patterns are extracted locally. Only your chosen photo or summary is shared with consent.',
            '30秒・32MB以内。端末で画像と音の傾向を抽出し、選んだ画像や要約だけを同意後に送ります。',
            '限30秒和32MB。在设备上提取画面和声音特征。经同意后仅发送所选图片或摘要。',
            'Máx. 30 s y 32 MB. Extraemos imágenes y patrones de sonido en tu dispositivo. Solo se envía lo elegido con tu permiso.',
            'Tối đa 30 giây và 32 MB. Trích ảnh và đặc điểm âm thanh trên máy. Chỉ gửi ảnh hoặc tóm tắt đã chọn khi bạn đồng ý.',
          )}
        </small>
        <input
          hidden
          ref={input}
          type="file"
          accept="video/*,audio/*"
          onChange={(ev) => {
            const f = ev.target.files?.[0]
            ev.target.value = ''
            if (f) void handle(f)
          }}
        />
        <div className="capRow">
          <button
            className="tiny"
            type="button"
            disabled={phase === 'reading'}
            onClick={() => input.current?.click()}
          >
            <Film size={15} />
            {phase === 'reading'
              ? t('장면 분석 중…', 'Reading…', '読み込み中…', '读取中…', 'Procesando…', 'Đang đọc…')
              : t('파일 선택', 'Choose file', 'ファイルを選択', '选择文件', 'Elegir archivo', 'Chọn tệp')}
          </button>
          {phase !== 'idle' && (
            <button type="button" className="tiny" onClick={clear}>
              <X size={15} />
              {t('취소', 'Cancel', 'キャンセル', '取消', 'Cancelar', 'Hủy')}
            </button>
          )}
        </div>
        {phase === 'error' && (
          <small role="alert">
            {t(
              '길이, 용량과 형식을 확인해 주세요. MP4, MP3 또는 WAV를 권장해요.',
              'Check duration, size and format. Try MP4, MP3 or WAV.',
              '長さ、容量と形式を確認してください。MP4・MP3・WAV推奨。',
              '请检查时长、大小和格式。建议使用 MP4、MP3 或 WAV。',
              'Comprueba duración, tamaño y formato. Prueba MP4, MP3 o WAV.',
              'Kiểm tra thời lượng, dung lượng và định dạng. Thử MP4, MP3 hoặc WAV.',
            )}
          </small>
        )}
        {sound && (
          <>
            <div className="capWave" aria-hidden="true">
              {sound.bars.map((value, i) => (
                <span key={i} style={{ height: 4 + value * 96 + '%' }} />
              ))}
            </div>
            <b>{summary}</b>
            <small>
              {t(
                '파일의 상대 음량이에요. 실제 소음도나 고장 원인은 알 수 없어요.',
                'Relative level in this file. It cannot establish room noise levels or a fault.',
                '録音内の相対音量です。実際の騒音や故障原因は特定できません。',
                '这是录音相对音量，无法判断实际噪声或故障原因。',
                'Nivel relativo del archivo. No mide el ruido ambiental ni identifica averías.',
                'Mức âm tương đối của tệp. Không xác định được độ ồn thực hoặc nguyên nhân lỗi.',
              )}
            </small>
            {sound.rms !== null && (
              <button className="tiny" type="button" onClick={() => onText(summary)}>
                <Plus size={14} />
                {t(
                  '설명에 소리 요약 추가',
                  'Add sound summary',
                  '説明に追加',
                  '添加到描述',
                  'Añadir al texto',
                  'Thêm vào mô tả',
                )}
              </button>
            )}
          </>
        )}
        {!!result?.frames.length && (
          <>
            <small>
              {t(
                '확인할 장면을 한 장 고르세요.',
                'Pick one frame for review.',
                '確認する画像を1枚選んでください。',
                '选择一帧进行检查。',
                'Elige una imagen para revisar.',
                'Chọn một ảnh cần xem.',
              )}
            </small>
            <div className="capFrames">
              {result.frames.map((frame, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => {
                    clear()
                    onPhoto(frame.file)
                  }}
                >
                  <img src={frame.url} alt="" />
                  {frame.time.toLocaleString(lang, { maximumFractionDigits: 1 })} s
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </details>
  )
}
