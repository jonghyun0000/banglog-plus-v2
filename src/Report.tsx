import { Followup } from './Followup'
import { labels as workLabels } from './workText'
import { WorkStart } from './Work'
import { HouseHint } from './HouseView'
import { CapturePreview } from './CaptureTools'
import { EstimateTools } from './EstimateTools'
import { asset } from './standalone'
import { Modal } from './Home'
import { More, ReadSteps, useResultNavigation } from './ReportControls'
import { getSetting, setSetting } from './locale'
import {
  ChevronLeft,
  ChevronDown,
  ZoomIn,
  MessageSquareText,
  Type,
  CircleCheck,
  Pencil,
  BookOpen,
  Calculator,
} from 'lucide-react'
import { useState, useRef, type MouseEvent } from 'react'
import { BookMarked, Check, ChevronRight, Crosshair, MapPin, Pipette, TriangleAlert } from 'lucide-react'
import { emergency, getTrade, type Kind } from './guide'
import { matchWallpapers, wallpapers } from './pricing'
import { type Entry } from './state'
import { CostExamples, Places } from './PlacesView'
import { Schematic } from './Schematic'
import { useLocale, amount, entryCurrency } from './locale'
import { guideFor, planFor } from './guideLocale'
import { localizeDiagnosis, localizeAdvice } from './triageLocale'
import { Material, Compare } from './LocalCosts'
import { EmergencyContacts } from './Settings'
import { Quotes } from './Records'
export { SaveDialog } from './Records'
import { hasSewageBackflow, analyzeTextSignals } from './triageSignals'
import { instantWarning } from './triageSafety'
import { ScanLine } from 'lucide-react'
import { Tracking } from './Tracking'

type Edit = { e: Entry; change: (data: Partial<Entry>) => void }
function Photo({ e, change }: Edit) {
  const { t } = useLocale()
  const [mode, setMode] = useState<'move' | 'sample'>()
  const ref = useRef<HTMLImageElement>(null)
  const box = e.diagnosis?.box
  function select(ev: MouseEvent<HTMLDivElement>) {
    if (!mode || !ref.current) return
    const image = ref.current,
      rect = image.getBoundingClientRect()
    const x = (ev.clientX - rect.left) / rect.width,
      y = (ev.clientY - rect.top) / rect.height
    if (mode === 'move' && box && e.diagnosis) {
      const [, , w, h] = box
      change({
        moved: true,
        diagnosis: {
          ...e.diagnosis,
          box: [
            Math.min(100 - w, Math.max(0, x * 100 - w / 2)),
            Math.min(100 - h, Math.max(0, y * 100 - h / 2)),
            w,
            h,
          ],
        },
      })
    } else if (mode === 'sample') {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const c = canvas.getContext('2d')!
      c.drawImage(
        image,
        Math.max(0, x * image.naturalWidth - 4),
        Math.max(0, y * image.naturalHeight - 4),
        9,
        9,
        0,
        0,
        1,
        1,
      )
      const hex =
        '#' +
        [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('')
      change({ hex, selected: undefined, tone: '직접 선택' })
    }
    setMode(undefined)
  }
  return (
    <div className="photoEdit">
      <div className={'observed ' + (mode ? 'crosshair' : '')} onClick={select}>
        <img
          ref={ref}
          src={e.image && asset(e.image)}
          alt={t(
            '점검 사진',
            'Inspection photo',
            '点検写真',
            '检查照片',
            'Foto de inspección',
            'Ảnh kiểm tra',
          )}
        />
        {box && (
          <span
            className="rectangle"
            style={{ left: box[0] + '%', top: box[1] + '%', width: box[2] + '%', height: box[3] + '%' }}
          />
        )}
      </div>
      <div className="row noPrint">
        {box && (
          <button className="tiny" onClick={() => setMode(mode === 'move' ? undefined : 'move')}>
            <Crosshair size={15} />
            {t('위치 조정', 'Move marker', '位置を調整', '调整位置', 'Mover marca', 'Chỉnh vị trí')}
          </button>
        )}
        {e.kind === 'wallpaper' && (
          <button className="tiny" onClick={() => setMode(mode === 'sample' ? undefined : 'sample')}>
            <Pipette size={15} />
            {t('벽지 색 추출', 'Pick color', '色を抽出', '提取颜色', 'Tomar color', 'Lấy màu')}
          </button>
        )}
        {e.hex && <span className="dotColor" style={{ backgroundColor: e.hex }} />}
      </div>
      {mode && (
        <small role="status">
          {mode === 'move'
            ? t(
                '사진에서 손상의 중심을 눌러 주세요.',
                'Tap the center of the damage.',
                '損傷の中心を押してください。',
                '点击破损处中心。',
                'Toca el centro del daño.',
                'Chạm vào giữa chỗ hư hỏng.',
              )
            : t(
                '반사광이 없는 멀쩡한 벽지를 눌러 주세요.',
                'Tap an undamaged spot without glare.',
                '光が反射しない正常な部分を押してください。',
                '点击无反光且完好的墙纸。',
                'Toca una zona intacta y sin reflejos.',
                'Chạm vào chỗ nguyên vẹn không bị lóa.',
              )}
        </small>
      )}
    </div>
  )
}
export function Report({
  e,
  change,
  history,
  save,
  region,
  setRegion,
  retry,
  testPhoto,
  manual,
  leave,
  leaveLabel,
  chooseKorea,
}: {
  leave?: () => void
  leaveLabel?: string
  chooseKorea?: () => void
  history: Entry[]
  save: () => void
  region: string
  setRegion: (r: string) => void
  testPhoto?: (kind: Kind) => void
  retry: () => void
  manual: () => void
  onNew?: (e: Entry) => void
} & Edit) {
  const { t, lang, country, openSettings, doneLabel, saveLabel, retryLabel, textLabel } = useLocale()
  const { kind, answer } = e,
    g = guideFor(kind, lang)
  const d = e.diagnosis ? localizeDiagnosis(e.diagnosis, lang) : undefined
  const advice = e.advice ? localizeAdvice(e.advice, lang) : undefined
  const ready = Number.isInteger(answer) && answer >= 0 && answer < g.options.length
  const sewage = (d?.sign === 'drain_backflow' && d.quality === 'clear') || hasSewageBackflow(e.note)
  // Saved reports can carry an explicit emergency even if an older urgent flag is absent.
  const textSignal = analyzeTextSignals(e.note).urgent
  const savedSignal = [d?.emergency, advice?.emergency].find((code) => code && code !== 'none')
  const signal = textSignal !== 'none' || d?.urgent || advice?.urgent ? textSignal : savedSignal || 'none'
  const override = signal !== 'none' ? instantWarning(signal, lang) : null
  const danger = !!(override || sewage || advice?.urgent || d?.urgent || emergency(kind, answer))
  const waiting = !danger && d?.condition === 'retake'
  const trade: Kind = getTrade(kind, answer)
  const illustrative = e.source === 'example'
  const fullWall = kind === 'wallpaper' && answer === 0 && !danger && (!d || d.condition === 'clear')
  const paper =
    wallpapers.find((w) => w.id === e.selected) ??
    matchWallpapers(e.tone ?? d?.tone ?? '아이보리', e.texture ?? d?.texture ?? '직물', e.hex)[0]
  const title =
    advice?.title ??
    (d?.sign === 'ceiling_water_mark' || d?.sign === 'drain_pool' ? d.observation : d?.title) ??
    g.name
  const tailored =
    !!advice &&
    (['하수구 냄새', '변기 작동 이상'].includes(e.advice!.title) ||
      ['drain_odor', 'toilet', 'supply', 'cooling'].includes(e.advice!.topic || '') ||
      ![
        'wallpaper',
        'leak',
        'drain',
        'heating',
        'electric',
        'moisture',
        'floor',
        'tile',
        'silicone',
      ].includes(kind))
  const instructions = override
    ? [override[1]]
    : advice?.urgent
      ? advice.steps
      : d?.urgent
        ? lang === 'ko'
          ? [d.followUp, d.reason]
          : [d.reason, d.followUp]
        : sewage
          ? planFor('drain', 2, lang)
          : tailored
            ? advice.steps
            : planFor(kind, answer, lang)
  const contactOnly = e.advice?.trade === '관리사무소' || e.advice?.trade === '통신사 고객센터'

  const [restoring, setRestoring] = useState(false)
  const [large, setLarge] = useState(() => getSetting('largeResults') === 'true')
  const [photo, setPhoto] = useState(false)
  const answerBox = useRef<HTMLDetailsElement>(null)
  const { screen, go, titleRef, top } = useResultNavigation(e.id)
  const canChoose = !waiting && !sewage && !override && !advice?.urgent && !d?.urgent && !tailored
  const actionable = !danger && !waiting && (ready || tailored)
  const overview = !actionable || screen === 'overview'
  const hasPhoto = !!e.image && !danger
  const request = t(
    '수리 요청 문자 보기',
    'See repair message',
    '修理の依頼文を見る',
    '查看维修申请文案',
    'Ver mensaje de reparación',
    'Xem tin nhắn yêu cầu sửa',
  )
  const costs = t(
    '수리비와 주변 업체 보기',
    'See costs and nearby pros',
    '費用と近くの業者を見る',
    '查看费用和附近商家',
    'Ver precios y profesionales',
    'Xem chi phí và tìm thợ',
  )
  const back = t(
    '결과로 돌아가기',
    'Back to results',
    '結果に戻る',
    '返回结果',
    'Volver al resultado',
    'Quay lại kết quả',
  )
  const providers = t(
    '주변 업체 찾기',
    'Find nearby pros',
    '近くの業者を探す',
    '查找附近商家',
    'Buscar profesionales',
    'Tìm thợ gần đây',
  )
  const picture = t(
    '사진 크게 보기',
    'Enlarge photo',
    '写真を拡大',
    '放大照片',
    'Ampliar foto',
    'Phóng to ảnh',
  )
  const showProof = t(
    '어떻게 판단했나요?',
    'How was this assessed?',
    '判断の根拠を見る',
    '查看判断依据',
    '¿Cómo se evaluó?',
    'Căn cứ đánh giá',
  )
  const heading =
    override?.[0] ??
    (sewage && !advice?.urgent && !d?.urgent
      ? guideFor('drain', lang).options[2]
      : danger && canChoose
        ? g.options[answer]
        : waiting
          ? t(
              '사진을 다시 찍어 주세요',
              'Take another photo',
              'もう一度撮影してください',
              '请重新拍照',
              'Haz otra foto',
              'Hãy chụp lại ảnh',
            )
          : title)
  const sectionTitle =
    screen === 'costs'
      ? t(
          '수리비와 주변 업체',
          'Costs and nearby pros',
          '修理費と近くの業者',
          '维修费用和附近商家',
          'Precios y profesionales',
          'Chi phí và thợ gần đây',
        )
      : t(
          '수리 요청 문자',
          'Repair message',
          '修理の依頼文',
          '维修申请文案',
          'Mensaje de reparación',
          'Tin nhắn yêu cầu sửa',
        )
  const messageFirst = contactOnly || trade === 'leak' || (trade === 'drain' && answer === 1)
  const choose = (i: number) => {
    if (answerBox.current) answerBox.current.open = false
    if (answer !== i) {
      change({ answer: i, follow: undefined })
      setRestoring(false)
    }
    top()
  }
  const options = (
    <section className="questions" aria-labelledby="check-condition">
      <h2 id="check-condition">{g.question}</h2>
      <p>
        {t(
          '아래에서 하나를 누르면 할 일이 나와요.',
          'Choose the closest match.',
          '近いものを一つ選んでください。',
          '请选择最接近的一项。',
          'Elige la opción más cercana.',
          'Chọn một câu phù hợp nhất.',
        )}
      </p>
      {g.options.map((o, i) => (
        <button key={i} onClick={() => choose(i)} className="choice" aria-pressed={answer === i}>
          <span>{o}</span>
          {answer === i ? <Check size={22} aria-hidden /> : <ChevronRight aria-hidden size={22} />}
        </button>
      ))}
      {!ready && (
        <>
          {' '}
          {kind === 'leak' || kind === 'electric' || kind === 'heating' ? (
            <p className="warning">
              {t(
                '전기 설비 근처에 물기가 있거나 가스 냄새가 나면 접근하지 말고 안전한 곳에서 도움을 요청하세요.',
                'If you smell gas or see water near wiring, stay away and call for help from safety.',
                'ガス臭や電気設備の近くに水気があれば離れて安全な場所から助けを求めてください。',
                '闻到燃气味或电气设备附近有水时请远离，在安全处求助。',
                'Si huele a gas o hay agua cerca del cableado, aléjate y pide ayuda desde un lugar seguro.',
                'Nếu ngửi thấy mùi gas hoặc có nước gần thiết bị điện, hãy tránh xa và gọi trợ giúp từ nơi an toàn.',
              )}
            </p>
          ) : null}
        </>
      )}
    </section>
  )
  const answerPicker =
    canChoose &&
    (ready ? (
      <details className="answerPicker noPrint" ref={answerBox}>
        <summary>
          {!danger && <CircleCheck aria-hidden size={20} />}
          <span>{g.options[answer]}</span>
          <strong>
            {t('상태 변경', 'Change', '変更', '更改', 'Cambiar', 'Thay đổi')}
            <ChevronDown size={18} aria-hidden />
          </strong>
        </summary>
        {options}
      </details>
    ) : (
      options
    ))

  const steps = (
    <section className={'panel steps ' + (danger ? 'danger' : '')}>
      <div className="stepHeading">
        <h2>
          {danger ? (
            <>
              <TriangleAlert size={22} />{' '}
              {t(
                '안전이 먼저예요',
                'Safety first',
                '安全を優先してください',
                '安全第一',
                'La seguridad es lo primero',
                'An toàn là trên hết',
              )}
            </>
          ) : (
            t(
              '지금 할 일',
              'What to do now',
              '今すること',
              '现在该做什么',
              'Qué hacer ahora',
              'Việc cần làm ngay',
            )
          )}
        </h2>
        {overview && <ReadSteps key={lang + instructions.join()} text={instructions.join(' ')} />}
      </div>
      <ol>
        {instructions.map((s, i) => (
          <li key={i}>
            <b aria-hidden="true">{i + 1}</b>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {danger && (
        <EmergencyContacts
          police={
            e.advice?.trade === '112' ||
            e.advice?.emergency === 'intrusion' ||
            d?.emergency === 'intrusion' ||
            signal === 'intrusion'
          }
        />
      )}
    </section>
  )
  const requestButton = (
    <button className="btn" onClick={() => go('request')}>
      <MessageSquareText aria-hidden size={23} />
      <span>{request}</span>
      <ChevronRight aria-hidden size={20} />
    </button>
  )
  const costsButton = (
    <button className="btn" onClick={() => go('costs')}>
      <Calculator aria-hidden size={23} />
      <span>{costs}</span>
      <ChevronRight aria-hidden size={20} />
    </button>
  )
  const toResult = (
    <button className="toolbarBtn" onClick={() => go('overview')}>
      <ChevronLeft size={22} aria-hidden />
      {back}
    </button>
  )
  return (
    <div
      className="report easyResult"
      data-danger={danger}
      data-large={large}
      data-overview={overview}
      data-photo={hasPhoto && overview && !waiting}
    >
      <div className="resultBar noPrint">
        {overview
          ? leave && (
              <button className="toolbarBtn returnBtn" onClick={leave}>
                <ChevronLeft size={22} aria-hidden />
                {leaveLabel}
              </button>
            )
          : toResult}
        <button
          className="toolbarBtn sizeSwitch"
          aria-pressed={large}
          onClick={() => {
            setLarge(!large)
            setSetting('largeResults', String(!large))
          }}
        >
          <Type size={22} aria-hidden />
          {large
            ? t('기본 글씨', 'Normal text', '標準の文字', '标准字号', 'Texto normal', 'Cỡ chữ thường')
            : t('글자 크게', 'Larger text', '文字を大きく', '放大文字', 'Texto grande', 'Chữ lớn')}
        </button>
        <button className="toolbarBtn" onClick={save}>
          <BookMarked size={17} />
          {history.some((r) => r.id === e.id)
            ? t('기록 수정', 'Update', '記録を編集', '更新记录', 'Actualizar', 'Cập nhật')
            : saveLabel}
        </button>
      </div>
      <div className="resultLayout">
        <div className="resultHeading">
          <span className="resultLabel">
            {illustrative || e.run?.sample
              ? t(
                  '수리 사례 · 예시',
                  'Sample report',
                  '修理事例・サンプル',
                  '维修示例',
                  'Informe de ejemplo',
                  'Hồ sơ mẫu',
                )
              : e.source === 'manual'
                ? t(
                    '증상별 안내',
                    'Guided check',
                    '症状別ガイド',
                    '症状指南',
                    'Guía por síntomas',
                    'Hướng dẫn theo triệu chứng',
                  )
                : t(
                    'Astra AI 분석',
                    'Astra AI check',
                    'Astra AI 分析',
                    'Astra AI 分析',
                    'Análisis de Astra AI',
                    'Phân tích Astra AI',
                  )}
          </span>

          <h1 ref={titleRef} tabIndex={-1}>
            {overview ? heading : sectionTitle}
          </h1>
          {!overview && <p>{ready && !tailored ? g.name + ' · ' + g.options[answer] : heading}</p>}
        </div>
        {overview && hasPhoto && (
          <button className="photoThumb" onClick={() => setPhoto(true)} aria-label={picture}>
            <img src={asset(e.image!)} alt="" />
            <span>
              <ZoomIn size={20} aria-hidden />
              <span>{picture}</span>
            </span>
          </button>
        )}
        {photo && hasPhoto && (
          <Modal close={() => setPhoto(false)} title={picture}>
            <Photo e={e} change={change} />
            <button className="btn photoDone" onClick={() => setPhoto(false)}>
              {back}
            </button>
          </Modal>
        )}
        <div className="resultCore">
          {danger && (
            <div className="urgentFirst" role="alert">
              {steps}
            </div>
          )}
          {overview && answerPicker}
          {waiting && (
            <div className="panel retryPanel">
              <p>{d?.followUp}</p>
              <p>
                {t(
                  '작동이 멈췄거나 소리가 나는 문제라면 사진 없이 증상과 오류 코드를 적어 주세요.',
                  'For noise or a malfunction, describe the symptoms and any error codes instead.',
                  '動作不良や異音は、症状とエラーコードを入力してください。',
                  '如有异常声音或故障，请输入症状及错误代码。',
                  'Si hay ruidos o fallos, describe los síntomas y los códigos de error.',
                  'Nếu có tiếng ồn hoặc máy ngừng chạy, hãy mô tả triệu chứng và mã lỗi.',
                )}
              </p>
              <button className="btn" onClick={retry}>
                {retryLabel}
              </button>{' '}
              <button className="btn secondary" onClick={manual}>
                {textLabel}
              </button>
            </div>
          )}

          {actionable && (
            <div className="resultGroup" hidden={!overview}>
              {steps}
              <div className="takeAction noPrint">
                {messageFirst ? requestButton : costsButton}
                {!contactOnly && (messageFirst ? costsButton : requestButton)}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="resultExtras" hidden={!overview}>
        {(e.done || e.memo) && (
          <div className="summary savedSummary">
            {' '}
            {e.done && (
              <p>
                <Check size={16} /> {doneLabel}{' '}
                {e.actualCost !== undefined && ' · ' + amount(e.actualCost, entryCurrency(e, country), lang)}{' '}
                {e.actualCode && ' · ' + e.actualCode}
              </p>
            )}
            {e.outcome && e.done && (
              <div className="wBanner">
                <b>
                  {workLabels(lang).trade} · {guideFor(e.outcome.trade, lang).name}
                </b>
                <small>
                  {e.outcome.cause} · {e.outcome.fix}
                </small>
                {(e.diagnosis || e.advice) && (
                  <small>
                    {(e.diagnosis?.kind || e.advice?.kind) === e.outcome.trade
                      ? workLabels(lang).matched
                      : workLabels(lang).different}
                  </small>
                )}
              </div>
            )}
            {e.memo && <p>{e.memo}</p>}
          </div>
        )}
        {actionable && !tailored && (
          <>
            <More
              title={
                <>
                  <BookOpen size={23} aria-hidden />
                  {t(
                    '그림으로 확인하기',
                    'View the diagram',
                    '図で確認',
                    '查看示意图',
                    'Ver diagrama',
                    'Xem sơ đồ',
                  )}
                </>
              }
            >
              <div className="drawing">
                <Schematic
                  imperial={country === 'US' && e.units !== 'metric'}
                  lang={lang}
                  kind={trade}
                  answer={kind === trade ? answer : 1}
                  {...e.size}
                  scope={e.scope}
                  color={country === 'KR' ? paper.hex : e.hex || '#e6dbcb'}
                />
              </div>
              {fullWall && !e.measured && (
                <small>
                  {t(
                    '예시 치수예요. 수리비 화면에서 실제 크기와 범위를 바꿀 수 있어요.',
                    'Example dimensions. Change measurements under Costs & pros.',
                    '寸法は一例です。費用・業者で変更できます。',
                    '示例尺寸。可在费用与商家中更改。',
                    'Medidas de ejemplo. Edítalas en Costes y servicios.',
                    'Kích thước mẫu. Sửa trong Chi phí và thợ.',
                  )}
                </small>
              )}
              <small>
                {t(
                  '입력한 증상에 따른 예시도예요. 실제 구조와 원인은 현장에서 확인하세요.',
                  'Illustration based on your answers. Confirm the layout and cause on site.',
                  '回答に基づく模式図です。構造や原因は現場で確認してください。',
                  '示意图基于您的回答。实际结构和原因需现场确认。',
                  'Esquema según tus respuestas. Confirma la estructura y la causa in situ.',
                  'Sơ đồ dựa trên câu trả lời của bạn. Cần kiểm tra cấu trúc và nguyên nhân tại chỗ.',
                )}
              </small>
            </More>
            <More
              title={
                <>
                  <Pencil size={21} aria-hidden />
                  {t(
                    '요청 문자에 설명 더하기',
                    'Add details to the message',
                    '依頼文に状況を追加',
                    '补充申请信息',
                    'Añadir datos al mensaje',
                    'Thêm chi tiết vào tin nhắn',
                  )}
                </>
              }
            >
              <Followup e={e} change={change} />
              {requestButton}
            </More>
          </>
        )}
        {advice && !danger && (
          <div className="noteBox">
            <b>
              {t(
                '추가로 확인해 주세요',
                'One more check',
                '追加の確認',
                '请再确认',
                'Una comprobación más',
                'Kiểm tra thêm',
              )}
            </b>
            <p>{advice.question}</p>
            <button className="link blue" onClick={manual}>
              {t(
                '증상 설명 보완하기',
                'Add details',
                '説明を補足',
                '补充说明',
                'Añadir detalles',
                'Bổ sung mô tả',
              )}{' '}
              <ChevronRight size={15} />
            </button>
          </div>
        )}

        {!danger && (d || advice || e.run || e.note) && (
          <More
            title={
              <>
                <ScanLine size={22} aria-hidden />
                {showProof}
              </>
            }
          >
            <div className="summary">
              {(advice || d) && (
                <>
                  <h3>
                    {advice
                      ? t(
                          '입력한 증상',
                          'Reported symptoms',
                          '入力した症状',
                          '所述症状',
                          'Síntomas indicados',
                          'Triệu chứng đã mô tả',
                        )
                      : t(
                          '사진과 설명에서 확인한 점',
                          'What we can see',
                          '写真と説明から分かること',
                          '从照片和描述中看到的情况',
                          'Lo que se observa',
                          'Những gì có thể thấy',
                        )}
                  </h3>
                  <p>{advice?.observation || d?.observation}</p>
                  {d && !d.urgent && (
                    <small>
                      {illustrative
                        ? t(
                            '예시 사진과 답변이에요.',
                            'Illustrative photo and scenario.',
                            '写真と状況は一例です。',
                            '照片和情境为示例。',
                            'Foto y situación de ejemplo.',
                            'Ảnh và tình huống minh họa.',
                          )
                        : d.reason}
                    </small>
                  )}
                  {e.moved && (
                    <small>
                      {t(
                        '표시 위치를 직접 조정했어요. 실제 크기는 줄자로 확인하세요.',
                        'Marker moved manually. Measure the actual size on site.',
                        '位置は手動で調整済みです。実寸は現場で測ってください。',
                        '标记已手动调整，请现场测量。',
                        'Marca ajustada a mano. Mide el tamaño real.',
                        'Bạn đã chỉnh vị trí đánh dấu. Hãy đo kích thước thực tế.',
                      )}
                    </small>
                  )}
                </>
              )}
              {e.note && <blockquote>{e.note}</blockquote>}
              {!danger && !waiting && !advice && (
                <button className="link blue" onClick={manual}>
                  {t(
                    '다른 증상으로 변경',
                    'Change symptoms',
                    '症状を変更',
                    '更改症状',
                    'Cambiar síntomas',
                    'Đổi triệu chứng',
                  )}{' '}
                  <ChevronRight size={16} />
                </button>
              )}
            </div>

            {e.run && !danger && (
              <div className="runInfo">
                <ScanLine size={16} /> {e.run.model === 'gpt-6.3-astra' ? 'Astra 6.3' : e.run.model} ·{' '}
                {e.run.recorded
                  ? t(
                      '예시 분석 기록',
                      'Recorded example',
                      '分析記録の例',
                      '示例分析记录',
                      'Ejemplo grabado',
                      'Kết quả mẫu đã lưu',
                    )
                  : e.run.sample
                    ? t(
                        '예시 사진 새 분석',
                        'New sample analysis',
                        'サンプル再分析',
                        '重新分析示例',
                        'Nuevo análisis de ejemplo',
                        'Phân tích lại ảnh mẫu',
                      )
                    : t(
                        '분석 완료',
                        'Analyzed',
                        '分析完了',
                        '分析完成',
                        'Análisis completo',
                        'Đã phân tích',
                      )}{' '}
                · {(e.run.ms / 1000).toLocaleString(lang, { maximumFractionDigits: 2 })} s
              </div>
            )}

            {illustrative && !danger && testPhoto && e.image && (
              <button className="recheck noPrint" onClick={() => testPhoto(kind)}>
                <ScanLine size={17} />
                {t(
                  '이 사진으로 AI 분석해 보기',
                  'Run AI on this photo',
                  'この写真でAI分析を試す',
                  '用这张照片体验 AI 分析',
                  'Analizar esta foto con IA',
                  'Thử AI với ảnh này',
                )}
                <ChevronRight size={15} />
              </button>
            )}
          </More>
        )}
        {!danger && !waiting && !advice && !(d || e.run || e.note) && (
          <button className="toolbarBtn" onClick={manual}>
            <Pencil aria-hidden size={18} />
            {t(
              '다른 증상으로 변경',
              'Change symptoms',
              '症状を変更',
              '更改症状',
              'Cambiar síntomas',
              'Đổi triệu chứng',
            )}
          </button>
        )}
        {actionable && (
          <>
            <HouseHint e={e} history={history} />
            {e.image && ready && e.source !== 'example' && <Tracking e={e} change={change} />}
          </>
        )}
      </div>
      {actionable && (
        <>
          {!contactOnly && (
            <div className="resultGroup costStage" hidden={screen !== 'costs'}>
              {!country ? (
                <section className="panel chooseCountry">
                  <h2>
                    {t(
                      '어느 나라에서 수리하나요?',
                      'Where is the repair?',
                      '修理する国を選択',
                      '在哪个国家维修？',
                      '¿En qué país es la reparación?',
                      'Bạn cần sửa ở nước nào?',
                    )}
                  </h2>
                  <p>
                    {t(
                      '지역에 맞는 가격과 업체를 안내하려면 거주 국가를 선택해 주세요.',
                      'Select your country for local prices and services.',
                      '費用や業者を確認するには居住国をお選びください。',
                      '请选择居住地以查看当地价格和服务。',
                      'Elige el país para consultar precios y servicios locales.',
                      'Chọn quốc gia để xem giá và dịch vụ địa phương.',
                    )}
                  </p>
                  {chooseKorea && (
                    <button className="btn" onClick={chooseKorea}>
                      {t('대한민국', 'South Korea', '韓国', '韩国', 'Corea del Sur', 'Hàn Quốc')}
                    </button>
                  )}
                  <button className="btn secondary" onClick={openSettings}>
                    {t(
                      '국가 목록에서 선택',
                      'Choose from all countries',
                      '国の一覧から選ぶ',
                      '从国家列表中选择',
                      'Elegir de la lista',
                      'Chọn từ danh sách quốc gia',
                    )}
                    <ChevronRight size={20} aria-hidden />
                  </button>
                </section>
              ) : (
                <>
                  <button
                    className="jumpToPros"
                    onClick={() => {
                      const list = document.getElementById('places')
                      list?.focus({ preventScroll: true })
                      list?.scrollIntoView({ block: 'start' })
                    }}
                  >
                    <MapPin aria-hidden size={21} />
                    {providers}
                    <ChevronDown aria-hidden size={20} />
                  </button>
                  {!danger && fullWall && (
                    <>
                      <Compare key={country} e={e} change={change} paper={paper} />
                      {e.image && <CapturePreview e={e} change={change} />}
                      <Material e={e} change={change} paper={paper} history={history} />
                    </>
                  )}
                  {!tailored && !fullWall && (
                    <div className="panel">
                      <CostExamples kind={trade} answer={kind === trade ? answer : 1} />
                    </div>
                  )}
                  {trade === 'leak' && (
                    <section className="panel">
                      <h3>
                        {t(
                          '누수 수리와 건조가 끝났나요?',
                          'Has the leak been fixed and the wall dried?',
                          '漏水の修理と乾燥は済みましたか？',
                          '漏水已修复且墙面已干燥吗？',
                          '¿Se reparó la fuga y se secó la pared?',
                          'Đã sửa chỗ rò và để tường khô chưa?',
                        )}
                      </h3>
                      <p>
                        {t(
                          '원인이 해결되고 벽이 완전히 마른 뒤에만 도배 예산을 비교하세요.',
                          'Wait until the source is fixed and the wall is completely dry before planning wallpaper work.',
                          '原因を解消し、壁が完全に乾いてから壁紙の張り替えを検討してください。',
                          '仅在源头修复且墙面完全干燥后考虑贴墙纸。',
                          'Espera a que se solucione la causa y la pared esté seca antes de empapelar.',
                          'Chỉ tính việc dán lại khi đã xử lý nguyên nhân và tường khô hoàn toàn.',
                        )}
                      </p>
                      <button
                        className="link blue"
                        aria-expanded={restoring}
                        onClick={() => setRestoring(!restoring)}
                      >
                        {restoring
                          ? t(
                              '복구 비교 닫기',
                              'Close comparison',
                              '比較を閉じる',
                              '关闭比较',
                              'Cerrar comparación',
                              'Đóng so sánh',
                            )
                          : t(
                              '수리·건조 확인 후 벽지 복구 비교',
                              'Fixed and dry · compare wallpaper',
                              '修理と乾燥を確認し壁紙を比較',
                              '已修好且干燥，比较墙纸',
                              'Reparada y seca, comparar opciones',
                              'Đã sửa và khô, so sánh giấy dán',
                            )}{' '}
                        <ChevronRight size={16} />
                      </button>
                    </section>
                  )}
                  {trade === 'leak' && restoring && (
                    <Compare
                      key={country + '-restore'}
                      e={{ ...e, kind: 'wallpaper', answer: 0 }}
                      paper={paper}
                      change={change}
                    />
                  )}
                  <WorkStart prices e={e} key={country + trade + e.scope + String(e.answer)} />
                  {!contactOnly && (
                    <div className="panel" id="places" tabIndex={-1}>
                      {tailored && (
                        <p>
                          {t(
                            '우선 연락할 곳',
                            'First contact',
                            '最初の連絡先',
                            '优先联系',
                            'Primer contacto',
                            'Nơi liên hệ trước',
                          )}{' '}
                          · {advice.trade}
                        </p>
                      )}
                      <Places
                        compact
                        key={country + trade}
                        region={region}
                        setRegion={setRegion}
                        kind={trade}
                      />
                    </div>
                  )}
                </>
              )}
              <div className="takeAction">{requestButton}</div>
            </div>
          )}
          <div className="resultGroup requestStage" hidden={screen !== 'request'}>
            <Quotes
              key={country}
              e={e}
              change={change}
              tailored={tailored}
              contactOnly={contactOnly}
              managerFirst={messageFirst}
            />
            {!contactOnly && (
              <>
                <EstimateTools e={e} change={change} />
                <WorkStart e={e} key={country + trade + e.scope + String(e.answer) + lang} />
              </>
            )}
          </div>
          {!overview && <div className="atEnd noPrint">{toResult}</div>}
        </>
      )}
    </div>
  )
}
