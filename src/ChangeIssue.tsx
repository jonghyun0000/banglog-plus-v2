import { useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { Modal } from './Home'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { useLocale } from './locale'
import { entry, type Entry } from './state'

// Start a separate manual check. Never carry a previous diagnosis, estimates,
// marker or emergency judgement across trades. No network or file picker.
export function correctedEntry(previous: Entry, kind: Kind): Entry {
  const next = entry(kind, 'manual', previous.note)
  // Keep the original signed class solely for the optional field comparison.
  const initialPrediction =
    previous.source === 'example' || previous.run?.sample
      ? undefined
      : (previous.initialPrediction ??
        (previous.run?.prediction
          ? {
              kind: previous.diagnosis?.kind ?? previous.advice?.kind ?? previous.kind,
              model: previous.run.model,
              proof: previous.run.prediction,
            }
          : undefined))
  return { ...next, initialPrediction, image: previous.image, room: previous.room }
}

export function ChangeIssue({ e, onNew }: { e: Entry; onNew: (entry: Entry) => void }) {
  const { t, lang } = useLocale()
  const [open, setOpen] = useState(false)
  const title = t(
    '어떤 문제인가요?',
    'What is the issue?',
    'どんな問題ですか？',
    '是什么问题？',
    '¿Cuál es el problema?',
    'Bạn gặp vấn đề gì?',
  )
  return (
    <>
      <button type="button" className="fixIssue" onClick={() => setOpen(true)}>
        {t('다른 문제 선택', 'Change issue', '問題を変更', '更改问题', 'Cambiar problema', 'Đổi vấn đề')}
        <ChevronRight size={16} aria-hidden />
      </button>
      {open && (
        <Modal title={title} close={() => setOpen(false)}>
          <p className="fixHint">
            {t(
              '입력한 사진과 설명은 그대로 두고, 선택한 문제로 다시 안내해요. AI에 전송하지 않아요.',
              'Keep the photo and description and start a new guide. Nothing is sent to AI.',
              '写真と説明を残して案内を切り替えます。AIへの送信はありません。',
              '保留照片和说明，重新选择问题。不会发送给 AI。',
              'Se conservan la foto y la descripción. La nueva guía no envía nada a la IA.',
              'Giữ ảnh và mô tả để xem hướng dẫn mới. Không gửi dữ liệu cho AI.',
            )}
          </p>
          <div className="issueChoices">
            {kinds.map((kind) => (
              <button
                type="button"
                key={kind}
                onClick={() => {
                  setOpen(false)
                  if (kind !== e.kind || e.diagnosis || e.advice) onNew(correctedEntry(e, kind))
                }}
              >
                {guideFor(kind, lang).name}
                {kind === e.kind ? <Check size={17} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
