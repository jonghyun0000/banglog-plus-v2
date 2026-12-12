import { ListChecks } from 'lucide-react'
import { useLocale } from './locale'
import { followQuestion } from './follow'
import type { Entry } from './state'
import { guideFor } from './guideLocale'
import { localizeDiagnosis } from './triageLocale'

export function Followup({ e, change }: { e: Entry; change: (patch: Partial<Entry>) => void }) {
  const { t, lang } = useLocale()
  const q = followQuestion(e, lang)
  if (!q) return null
  const observed = e.diagnosis ? localizeDiagnosis(e.diagnosis, lang).observation : ''
  return (
    <section className="blFollow noPrint">
      <h3>
        <ListChecks size={18} />
        {t('추가 확인', 'Follow-up', '追加確認', '补充确认', 'Una pregunta más', 'Xác nhận thêm')}
      </h3>
      <dl>
        {observed && (
          <div>
            <dt>{t('사진 단서', 'In the photo', '写真の手がかり', '照片线索', 'En la foto', 'Trong ảnh')}</dt>
            <dd>{observed}</dd>
          </div>
        )}
        <div>
          <dt>{t('선택한 상태', 'Your selection', '選択した状態', '所选状态', 'Tu selección', 'Đã chọn')}</dt>
          <dd>{guideFor(e.kind, lang).options[e.answer]}</dd>
        </div>
        <div>
          <dt>{t('미확인', 'Unconfirmed', '未確認', '待确认', 'Por verificar', 'Chưa rõ')}</dt>
          <dd>{q.limit}</dd>
        </div>
      </dl>
      <fieldset>
        <legend>{q.question}</legend>
        <div>
          {q.options.map((option, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={e.follow === i}
              onClick={() => change({ follow: e.follow === i ? undefined : i })}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        {q.selected ? (
          <>
            <small>
              {t(
                '요청서에 추가되는 문구',
                'Added to the request',
                '依頼文に追加',
                '将加入申请',
                'Se añade a la solicitud',
                'Thêm vào yêu cầu',
              )}
            </small>
            <p>{q.selected}</p>
          </>
        ) : e.follow === 2 ? (
          <small>
            {t(
              '확인되지 않은 내용은 요청서에 넣지 않아요.',
              'Unconfirmed details stay out of the request.',
              '未確認の情報は依頼文に追加しません。',
              '未确认的信息不会加入申请。',
              'La solicitud omite los datos sin confirmar.',
              'Không thêm thông tin chưa xác nhận vào yêu cầu.',
            )}
          </small>
        ) : null}
      </div>
    </section>
  )
}
