import { useState } from 'react'
import { ArrowUpRight, BookOpen, Check, ChevronRight } from 'lucide-react'
import { Modal } from './Home'
import { useLocale } from './locale'
import { koreanRoll, money, needed } from './market'
import { copyFor } from './marketText'
import { estimateRepairs, type Wallpaper } from './pricing'
import type { Entry } from './state'
import { displayLength, lengthUnit } from './units'

function PatchDrawing({ step, color }: { step: number; color: string }) {
  return (
    <svg
      width="70"
      height="62"
      viewBox="0 0 70 62"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <rect x="2" y="2" width="66" height="58" rx="9" fill="#fff" stroke="#c5d4e9" />
      <rect x="9" y="9" width="52" height="44" rx="3" fill={color} />
      <g stroke="#2454b4" strokeWidth="2">
        {step === 0 && (
          <>
            <path d="M15 17h40m-40-3v6m40-6v6" />
            <path d="M18 32l12 6 5-8 7 6 10-9" stroke="#564c42" />
          </>
        )}
        {step === 1 && (
          <>
            <path d="M19 20h32v25H19z" fill="white" strokeDasharray="3 3" />
            <path d="M25 26h20l-20 6h20l-20 6h20" stroke="#80a8fa" />
          </>
        )}
        {step === 2 && (
          <>
            <path d="M19 19h32v25H19z" strokeDasharray="3 3" opacity=".55" />
            <path d="M30 31H15l5-5m-5 5 5 5m20-5h15l-5-5m5 5-5 5" />
          </>
        )}
      </g>
    </svg>
  )
}

export function PatchGuide({ e, paper, edit }: { e: Entry; paper: Wallpaper; edit: () => void }) {
  const { t, lang, country } = useLocale()
  const [open, setOpen] = useState(false)
  const [spare, setSpare] = useState<boolean>()
  const qty = needed(e.size, 'patch', koreanRoll(paper))
  const cost = country === 'KR' ? estimateRepairs({ ...e.size, wallpaper: paper })[0] : undefined
  const imperial = country === 'US' && e.units !== 'metric'
  if (!qty || cost?.quoteOnly) return null
  const tr = copyFor(lang)
  const title = t(
    '직접 고치는 방법',
    'How to patch it',
    '自分で補修する手順',
    '如何自行修补',
    'Cómo repararlo',
    'Cách tự vá',
  )
  const question = t(
    '같은 벽지가 남아 있나요?',
    'Do you have matching wallpaper?',
    '同じ壁紙が残っていますか？',
    '家里有剩余的同款墙纸吗？',
    '¿Te queda el mismo papel?',
    'Bạn còn giấy dán cùng loại không?',
  )
  const length = displayLength(qty.side, 'cm', imperial).toLocaleString(lang, { maximumFractionDigits: 2 })
  const steps = [
    t(
      '조각을 벽에 대고 무늬를 맞춰 보세요. 색이 다르면 구석에서 먼저 비교하세요.',
      'Hold the piece against the wall and match the pattern. Compare shades in a corner first.',
      '紙片を壁に当て、柄と色を隅で確認しましょう。',
      '先在墙角比对颜色，再把纸片贴着墙对齐花纹。',
      'Prueba el tono en una esquina y alinea el dibujo con la pared.',
      'So màu ở góc tường rồi đặt miếng giấy lên tường để căn hoa văn.',
    ),
    t(
      '벽이 말랐는지 확인하고, 벽지 종류에 맞는 보수용 접착제를 제품 설명대로 바르세요.',
      'Check that the wall is dry. Use a compatible wallpaper adhesive according to its label.',
      '壁の乾燥を確認し、壁紙に合う補修用のりを説明書に従って塗ります。',
      '确认墙面干燥，按说明使用适合该墙纸的修补胶。',
      'Comprueba que la pared esté seca. Aplica adhesivo compatible según las instrucciones.',
      'Kiểm tra tường đã khô. Dùng keo phù hợp với giấy dán theo hướng dẫn.',
    ),
    t(
      '조각을 맞춘 뒤 가운데에서 가장자리 쪽으로 살살 눌러 공기를 빼고 말리세요.',
      'Align the patch. Smooth from the center to the edges to remove air, then let it dry.',
      '位置を合わせ、中心から端に向かって空気を抜き、乾かします。',
      '对齐纸片，从中间向外轻压排出空气后晾干。',
      'Alinea el parche. Alisa desde el centro hacia los bordes para sacar el aire y deja secar.',
      'Căn miếng vá, vuốt nhẹ từ giữa ra mép để đẩy khí rồi để khô.',
    ),
  ]
  return (
    <>
      <button
        type="button"
        className="inlineNext patchOpen"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <BookOpen aria-hidden size={18} />
        {title}
        <ChevronRight aria-hidden size={16} />
      </button>
      {open && (
        <Modal title={title} close={() => setOpen(false)}>
          <div className="patchGuide">
            <h3>{question}</h3>
            <div className="patchChoice" role="group" aria-label={question}>
              {[true, false].map((has) => (
                <button
                  type="button"
                  key={String(has)}
                  aria-pressed={spare === has}
                  onClick={() => setSpare(has)}
                >
                  {spare === has && <Check size={16} aria-hidden />}
                  {has
                    ? t('네, 있어요', 'Yes', 'はい', '有', 'Sí', 'Có')
                    : t('없어요', 'No', 'いいえ', '没有', 'No', 'Không')}
                </button>
              ))}
            </div>
            <output aria-live="polite">
              {spare === undefined
                ? cost
                  ? tr('patchCost')
                  : t(
                      '남은 벽지가 있으면 같은 무늬를 맞추기 쉬워요.',
                      'Spare wallpaper can help you match the pattern.',
                      '余った壁紙があれば柄を合わせやすくなります。',
                      '用剩下的墙纸更容易对齐花纹。',
                      'El papel sobrante facilita igualar el dibujo.',
                      'Giấy dán còn dư giúp bạn căn hoa văn dễ hơn.',
                    )
                : spare
                  ? t(
                      '접착제만 구입',
                      'Adhesive only',
                      '接着剤のみ',
                      '只买胶水',
                      'Solo adhesivo',
                      'Chỉ mua keo',
                    )
                  : t(
                      '접착제와 새 벽지 1롤',
                      'Adhesive and one roll',
                      '接着剤と壁紙1巻',
                      '胶水和一卷墙纸',
                      'Adhesivo y un rollo',
                      'Keo và một cuộn giấy',
                    )}
              {cost && spare !== undefined && <b> · {money(lang, spare ? cost.low : cost.high)}</b>}
            </output>
            <div className="patchSize">
              <b>
                {tr('spare')} · {length} × {length} {lengthUnit('cm', imperial)}
              </b>
              <span>
                {tr(e.measured ? 'verified' : 'unverified')} · {tr(imperial ? 'patchInches' : 'patchNote')}
              </span>
              {country && (
                <button
                  type="button"
                  className="toolbarBtn"
                  onClick={() => {
                    setOpen(false)
                    edit()
                  }}
                >
                  {t(
                    '손상 길이 바꾸기',
                    'Edit tear length',
                    '傷の長さを変更',
                    '更改破损长度',
                    'Cambiar longitud',
                    'Đổi chiều dài',
                  )}
                  <ChevronRight size={16} aria-hidden />
                </button>
              )}
            </div>
            <ol>
              {steps.map((s, i) => (
                <li key={i}>
                  <PatchDrawing color={paper.hex} step={i} />
                  <span>
                    {i + 1}. {s}
                  </span>
                </li>
              ))}
            </ol>
            {cost && (
              <a className="toolbarBtn" href={cost.url} rel="noreferrer" target="_blank">
                {tr('glue')}
                <ArrowUpRight aria-hidden size={16} />
              </a>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
