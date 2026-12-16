import { TourPreferences } from './TourReview'
import { ManagerTour, useDeskTitle } from './ManagerTour'
import { demoStage, receiveSample, sampleRequest, nextDemo } from './tourTicket'
import { canCollect, trackStep } from './insights'
import { useEffect, useLayoutEffect, useRef, useState, useReducer } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Inbox,
  Check,
  ChevronRight,
  ClipboardList,
  Globe2,
  MapPin,
  MessageSquareText,
  ScanLine,
  X,
} from 'lucide-react'
import { guideFor } from './guideLocale'
import { langs, names, tag, useLocale, type Lang } from './locale'
import { planForResident } from './residentPlan'
import { proofText } from './residentWords'
import { example } from './state'
import { localizeDiagnosis } from './triageLocale'
import { usCosts } from './usCosts'
import './welcome.css'
import './tourReview.css'

type Props = { startAtInbox: boolean; close: () => void; photo: () => void; language: (lang: Lang) => void }

export function Welcome({ close, photo, language, startAtInbox }: Props) {
  const { t, lang, brand, closeLabel } = useLocale()
  const [step, setStep] = useState(startAtInbox ? 3 : 0)
  const [sample, setSample] = useState(() => ({
    ...example('leak'),
    caseScope: 'US-CA' as const,
    residentRole: 'tenant' as const,
  }))
  const [ticket, dispatch] = useReducer(nextDemo, null, () => receiveSample(sample, lang))
  const deskTitle = useDeskTitle(ticket)
  const submitSample = () => {
    trackStep('start', lang)
    trackStep('inbox', lang)
    dispatch({ type: 'receive', ticket: receiveSample(sample, lang) })
    setStep(3)
  }
  useEffect(() => {
    trackStep('shown', lang)
  }, [lang])
  useEffect(() => {
    if (step !== 3) return
    if (ticket.status === 'assigned' || ticket.invoice === 'approved')
      trackStep(ticket.status === 'assigned' ? 'assigned' : 'closed', lang)
  }, [lang, step, ticket.status, ticket.invoice])
  const stage = step < 3 ? 0 : demoStage(ticket)
  const residentTurn =
    step < 3 || (!ticket.followUp && (ticket.status === 'assigned' || ticket.status === 'finished'))
  const role = residentTurn
    ? t('세입자', 'Resident', '入居者', '住户', 'Residente', 'Cư dân')
    : t('관리자', 'Manager', '管理者', '物业', 'Gestor', 'Quản lý')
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
    t('신고', 'Report', '申告', '报修', 'Aviso', 'Báo lỗi'),
    t('배정', 'Dispatch', '手配', '派单', 'Asignación', 'Phân công'),
    t('확인', 'Review', '確認', '审核', 'Revisión', 'Kiểm tra'),
  ]
  const title = [
    t(
      '사진 한 장으로 수리 접수부터 결과 확인까지',
      'One photo starts a repair request',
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
      '관리실에 보낼 요청문',
      'Message to management',
      '管理会社への依頼文',
      '给物业的报修消息已生成',
      'Mensaje para la administración',
      'Tin nhắn gửi ban quản lý',
    ),
    deskTitle,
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
  }, [step, ticket.status, ticket.followUp, ticket.approval, ticket.invoice])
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
            <li key={i} data-lit={i <= stage} aria-current={i === stage ? 'step' : undefined}>
              {i !== 0 && <ChevronRight size={15} aria-hidden />}
              <span>{stage > i ? <Check size={14} /> : i + 1}</span>
              {name}
            </li>
          ))}
        </ol>
        {step > 0 && (
          <div className="tourRole" data-resident={residentTurn}>
            {role}{' '}
            <span>
              ·{' '}
              {step === 1
                ? t(
                    'AI 사진 분석 예시',
                    'Sample AI photo check',
                    'AI写真分析例',
                    'AI 照片分析示例',
                    'Ejemplo de análisis con IA',
                    'Ví dụ phân tích ảnh AI',
                  )
                : step === 2
                  ? t(
                      '체험용 · 실제 발송 안 함',
                      'Demo · Nothing is sent',
                      'デモ・送信なし',
                      '模拟 · 不会发送',
                      'Demo · Sin envío',
                      'Mô phỏng · Không gửi thật',
                    )
                  : t('모의 체험', 'Demo', 'デモ', '模拟', 'Demo', 'Mô phỏng')}
            </span>
          </div>
        )}
        <h2 id="tourTitle" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {step === 0 && (
          <>
            <p>
              {t(
                '세입자로 누수를 신고해 보세요. 관리자로 전환해 업체를 배정하고 수리 전후와 청구서를 확인할 수 있어요.',
                'Report a leak as a resident. Then switch to the manager’s inbox to assign a team, check the work and review the bill.',
                '入居者として漏水を報告し、管理会社の画面で業者を手配して結果を確認できます。',
                '以住户身份报告漏水，再切换到物业收件箱，指派维修团队并跟进结果。',
                'Reporta una fuga como residente. Luego pasa al buzón de gestión, asigna un equipo y revisa el resultado.',
                'Báo rò nước với tư cách cư dân, rồi chuyển sang ban quản lý để phân công và theo dõi kết quả.',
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
                  '지금도 물이 떨어지나요?',
                  'Is water still dripping?',
                  '今も水が滴っていますか？',
                  '现在还在滴水吗？',
                  '¿Sigue goteando?',
                  'Nước còn nhỏ giọt không?',
                )}
              </legend>
              <div>
                {[1, 0].map((answer) => (
                  <button
                    key={answer}
                    type="button"
                    aria-pressed={sample.answer === answer}
                    onClick={() => {
                      if (sample.answer !== answer) {
                        const updated = { ...sample, answer }
                        setSample(updated)
                        dispatch({ type: 'reset', ticket: receiveSample(updated, lang) })
                      }
                    }}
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
            <section className="tourDraft">
              <div>
                <img src={sample.image} alt="" />
                <div>
                  <b>{guide.name}</b>
                  <small>4B · San Jose, CA</small>
                </div>
              </div>
              <p>{sampleRequest(sample, lang)}</p>
            </section>
            <TourPreferences ticket={ticket} dispatch={dispatch} />
          </>
        )}
        {step === 3 ? (
          <ManagerTour
            key={ticket.status === 'assigned' && !ticket.followUp ? ticket.status + lang : ticket.status}
            ticket={ticket}
            image={sample.image}
            dispatch={dispatch}
            resident={() => setStep(2)}
            restart={() => {
              const fresh = { ...sample, answer: 1 }
              setSample(fresh)
              dispatch({ type: 'reset', ticket: receiveSample(fresh, lang) })
              setStep(0)
            }}
            close={close}
            photo={photo}
          />
        ) : (
          <div className="tourControls">
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (step === 2) return submitSample()
                if (step === 0) trackStep('start', lang)
                setStep(step + 1)
              }}
            >
              {step === 2 ? <Inbox size={19} /> : step === 1 ? <MessageSquareText size={19} /> : null}
              {step === 0
                ? t(
                    '세입자로 시작하기',
                    'Start as a resident',
                    '入居者として開始',
                    '以住户身份开始',
                    'Empezar como residente',
                    'Bắt đầu với vai trò cư dân',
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
                      '모의 접수하고 관리실로 이동',
                      'View in the manager’s inbox',
                      'デモ送信して管理受付へ',
                      '模拟提交并查看物业收件箱',
                      'Simular envío y ver el buzón',
                      'Gửi thử và mở hộp thư quản lý',
                    )}
              {step !== 2 && <ArrowRight size={19} />}
            </button>
            {step === 0 ? (
              <>
                <button type="button" className="deskShortcut" onClick={submitSample}>
                  <Inbox size={17} />
                  {t(
                    '관리실 접수함부터 체험하기',
                    'Skip to the manager’s inbox',
                    '管理会社の受付から体験',
                    '从物业收件箱开始',
                    'Empezar en el buzón de gestión',
                    'Thử từ hộp thư ban quản lý',
                  )}
                </button>
                <small>
                  {canCollect()
                    ? t(
                        '가입 없이 체험 · 진행 단계를 익명으로 집계해요',
                        'No sign-up. Demo steps are counted anonymously.',
                        '登録不要。体験の進行を匿名で集計します。',
                        '无需注册。体验进度将匿名统计。',
                        'Sin registro. Contamos los pasos de forma anónima.',
                        'Không cần đăng ký. Các bước được thống kê ẩn danh.',
                      )
                    : t(
                        '가입이나 사진 업로드 없이 체험하세요.',
                        'No sign-up or photo upload needed.',
                        '登録・アップロード不要です。',
                        '无需注册或上传。',
                        'Sin registro ni carga de fotos.',
                        'Không cần đăng ký hay tải ảnh lên.',
                      )}
                </small>
              </>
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
        )}
      </div>
    </dialog>
  )
}
