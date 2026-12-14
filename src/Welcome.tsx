import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  Globe2,
  MapPin,
  MessageSquareText,
  ScanLine,
  X,
} from 'lucide-react'
import { draft } from './draft'
import { guideFor } from './guideLocale'
import { langs, names, tag, useLocale, type Lang } from './locale'
import { planForResident } from './residentPlan'
import { proofText } from './residentWords'
import { example } from './state'
import { localizeDiagnosis } from './triageLocale'
import { usCosts } from './usCosts'
import './welcome.css'

type Props = { close: () => void; photo: () => void; language: (lang: Lang) => void }

export function Welcome({ close, photo, language }: Props) {
  const { t, lang, brand, closeLabel } = useLocale()
  const [step, setStep] = useState(0)
  const [sample, setSample] = useState(() => ({
    ...example('leak'),
    caseScope: 'US-CA' as const,
    residentRole: 'tenant' as const,
  }))
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const guide = guideFor(sample.kind, lang)
  const plan = planForResident(sample, 'US')
  const finding = localizeDiagnosis(sample.diagnosis!, lang)
  const [offer] = usCosts('leak', sample.answer, lang, {
    region: 'San Jose, CA',
    santaClara: true,
    metro: true,
    market: '41940',
    rate: 104.08,
  })
  const stages = [
    t('사진', 'Photo', '写真', '照片', 'Foto', 'Ảnh'),
    t('대응 방법', 'Plan', '対応', '方案', 'Plan', 'Xử lý'),
    t('수리 요청', 'Request', '依頼', '报修', 'Solicitud', 'Yêu cầu'),
  ]
  const title = [
    t(
      '세입자의 사진 한 장이 수리 요청서가 됩니다',
      'Turn a resident’s photo into a repair request',
      '入居者の写真1枚から修理依頼を作成',
      '用住户的一张照片生成报修单',
      'De la foto del inquilino a la solicitud de reparación',
      'Từ ảnh của cư dân đến yêu cầu sửa chữa',
    ),
    t(
      '천장에 누수 흔적이 보여요',
      'A possible ceiling leak',
      '天井に水漏れの跡があります',
      '天花板可能漏水',
      'Posible fuga en el techo',
      'Trần nhà có thể bị rò nước',
    ),
    t(
      '관리실에 보낼 요청문이 완성됐어요',
      'Message to management',
      '管理会社への依頼文ができました',
      '给物业的报修消息已生成',
      'Mensaje para la administración',
      'Tin nhắn gửi ban quản lý',
    ),
  ][step]
  useLayoutEffect(() => {
    const el = dialog.current!
    const overflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = overflow
    }
  }, [])
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    dialog.current?.scrollTo(0, 0)
  }, [step])
  return (
    <dialog
      className="introTour"
      ref={dialog}
      aria-labelledby="tourTitle"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) close()
      }}
      onCancel={(ev) => {
        ev.preventDefault()
        close()
      }}
    >
      <div className="tourBox">
        <div className="tourHead">
          <strong>
            <img src="/logo.svg" width="26" height="26" alt="" />
            {brand} <em>Plus</em>
          </strong>
          <label>
            <Globe2 size={15} aria-hidden />
            {names[lang]}
            <select aria-label="Language" value={lang} onChange={(ev) => language(ev.target.value as Lang)}>
              {langs.map((id) => (
                <option lang={tag(id)} key={id} value={id}>
                  {names[id]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="iconButton" onClick={close} aria-label={closeLabel}>
            <X size={20} />
          </button>
        </div>
        <ol className="tourStages">
          {stages.map((name, i) => (
            <li key={i} data-lit={i <= step} aria-current={i === step ? 'step' : undefined}>
              {i !== 0 && <ChevronRight size={15} aria-hidden />}
              <span>{step > i ? <Check size={14} /> : i + 1}</span>
              {name}
            </li>
          ))}
        </ol>
        <h2 id="tourTitle" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {step === 0 && (
          <>
            <p>
              {t(
                '예시 사진으로 AI가 안내하는 대처법과 지역별 예상 비용, 관리실에 보낼 문자를 확인해 보세요.',
                'Try a sample photo to see the AI repair plan, local cost range and a message for management.',
                'サンプル写真でAIの対応案、地域の費用目安、管理会社への依頼文を確認できます。',
                '用示例照片体验 AI 处理建议、当地费用范围和物业报修消息。',
                'Prueba una foto de ejemplo y descubre el plan de la IA, el coste local y el mensaje para administración.',
                'Dùng ảnh mẫu để xem hướng dẫn của AI, chi phí địa phương và tin nhắn gửi ban quản lý.',
              )}
            </p>
            <div className="tourPhoto">
              <img src={sample.image} fetchPriority="high" alt={finding.observation} />
              <span>
                <MapPin size={13} aria-hidden /> San Jose, CA
              </span>
              <strong>
                {sample.answer === 0
                  ? t(
                      '“천장에 마른 얼룩이 남았어요.”',
                      '“There’s a dry stain on my ceiling.”',
                      '「天井に乾いた染みが残っています」',
                      '“天花板上有干水渍。”',
                      '«Hay una mancha seca en el techo».',
                      '“Trần nhà còn vết ố khô.”',
                    )
                  : t(
                      '“천장에서 물이 떨어져요.”',
                      '“My ceiling is dripping.”',
                      '「天井から水が落ちています」',
                      '“天花板在滴水。”',
                      '«Gotea agua del techo».',
                      '“Trần nhà tôi đang nhỏ nước.”',
                    )}
              </strong>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <fieldset className="tourChoice">
              <legend>
                {t(
                  '상태를 바꿔 안내를 비교해 보세요',
                  'Switch symptoms to compare the advice',
                  '状態を変えて対応を比較',
                  '切换症状以比较建议',
                  'Cambia el síntoma y compara',
                  'Đổi tình trạng để so sánh hướng dẫn',
                )}
              </legend>
              <div>
                {[1, 0].map((answer) => (
                  <button
                    key={answer}
                    type="button"
                    aria-pressed={sample.answer === answer}
                    onClick={() => setSample({ ...sample, answer })}
                  >
                    {answer
                      ? t(
                          '계속 떨어져요',
                          'Still dripping',
                          '水が落ちる',
                          '仍在滴水',
                          'Sigue goteando',
                          'Vẫn nhỏ nước',
                        )
                      : t(
                          '마른 얼룩만 있어요',
                          'Dry stain only',
                          '乾いた染みだけ',
                          '只有干水渍',
                          'Solo mancha seca',
                          'Chỉ còn vết khô',
                        )}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="tourPlan" aria-live="polite" aria-atomic="true">
              <div>
                <ScanLine size={19} />
                <div>
                  <b>
                    {t(
                      '지금 할 일',
                      'What to do now',
                      '今すること',
                      '现在该做什么',
                      'Qué hacer ahora',
                      'Việc cần làm ngay',
                    )}
                  </b>
                  <p>{guide.first[sample.answer]}</p>
                </div>
              </div>
              <div>
                <ClipboardList size={19} />
                <div>
                  <b>
                    {t(
                      '남겨 둘 증거',
                      'What to document',
                      '残す記録',
                      '留存证据',
                      'Qué documentar',
                      'Cần ghi lại',
                    )}
                  </b>
                  <p>{t(...proofText[plan.proof[0]])}</p>
                </div>
              </div>
              <div>
                <MapPin size={19} />
                <div>
                  <b>
                    {offer.label} · {offer.price}
                  </b>
                  <p>
                    San Jose, CA ·{' '}
                    <a href={offer.url} target="_blank" rel="noreferrer">
                      {t(
                        '참고 가격',
                        'Published range',
                        '参考価格',
                        '参考价格',
                        'Rango publicado',
                        'Giá tham khảo',
                      )}{' '}
                      ↗
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p>
              {t(
                '체험용 초안입니다. 실제로 전송되지 않아요.',
                'Preview only. Nothing is sent.',
                'デモ用の下書きです。送信されません。',
                '仅供预览，不会发送。',
                'Vista previa. No se enviará el mensaje.',
                'Chỉ xem trước. Tin nhắn sẽ không được gửi.',
              )}
            </p>
            <section className="tourDraft">
              <div>
                <img src={sample.image} alt="" />
                <div>
                  <b>{guide.name}</b>
                  <small>San Jose, CA</small>
                </div>
              </div>
              <p>{draft(sample, lang, 'US', false, false, plan.recipients[0])}</p>
            </section>
          </>
        )}
        <div className="tourControls">
          <button type="button" className="btn" onClick={() => (step === 2 ? photo() : setStep(step + 1))}>
            {step === 2 ? <Camera size={19} /> : step === 1 ? <MessageSquareText size={19} /> : null}
            {step === 0
              ? t(
                  '대응 방법 보기',
                  'See the repair plan',
                  '対応案を見る',
                  '查看处理方案',
                  'Ver el plan de reparación',
                  'Xem hướng xử lý',
                )
              : step === 1
                ? t(
                    '관리실 요청문 미리 보기',
                    'Preview the repair request',
                    '依頼文を確認',
                    '预览报修消息',
                    'Ver la solicitud',
                    'Xem yêu cầu sửa chữa',
                  )
                : t(
                    '내 사진으로 시작하기',
                    'Try my own photo',
                    '自分の写真で試す',
                    '用自己的照片试试',
                    'Probar con mi foto',
                    'Thử với ảnh của tôi',
                  )}
            {step !== 2 && <ArrowRight size={19} />}
          </button>
          {step === 0 ? (
            <small>
              {t(
                '가입이나 사진 업로드 없이 체험하세요.',
                'No sign-up or upload needed.',
                '登録・アップロード不要です。',
                '无需注册或上传。',
                'Sin registro ni carga de fotos.',
                'Không cần đăng ký hay tải ảnh lên.',
              )}
            </small>
          ) : (
            <div>
              <button onClick={() => setStep(step - 1)}>
                <ArrowLeft size={15} />
                {t('이전', 'Back', '戻る', '上一步', 'Atrás', 'Quay lại')}
              </button>
              <button onClick={close}>
                {t(
                  '홈 둘러보기',
                  'Explore the app',
                  'ホームを見る',
                  '浏览主页',
                  'Explorar la app',
                  'Khám phá ứng dụng',
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
