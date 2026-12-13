import { useEffect, useRef, useState } from 'react'
import { Scale, ChevronDown, ExternalLink } from 'lucide-react'
import { issues, suggestCase, type CaseResult, type CaseScope, type Issue, type CaseQuery } from './caseQuery'
import { useLocale } from './locale'
import { http, type Entry } from './state'
import { regionFor } from './residentPlan'
import { getTrade } from './guide'

function useCaseLabels() {
  const { t } = useLocale()
  const topics: Record<Issue, string> = {
    water: t(
      '누수·배수·침수',
      'Leaks and drainage',
      '水漏れ・排水',
      '漏水与排水',
      'Fugas y desagües',
      'Rò rỉ và thoát nước',
    ),
    repair: t(
      '임대주택 수선',
      'Rental repairs',
      '賃貸住宅の修繕',
      '租房维修',
      'Reparaciones del alquiler',
      'Sửa nhà thuê',
    ),
    deposit: t(
      '퇴거·보증금·원상회복',
      'Move-out and deposits',
      '退去・敷金',
      '退租与押金',
      'Desalojo y fianza',
      'Trả nhà và tiền cọc',
    ),
    nuisance: t(
      '소음·이웃 간 피해',
      'Noise and neighbors',
      '騒音・近隣問題',
      '噪音与邻里纠纷',
      'Ruido y vecinos',
      'Tiếng ồn và hàng xóm',
    ),
    premises: t(
      '시설물 안전사고',
      'Premises injuries',
      '施設内の事故',
      '设施安全事故',
      'Accidentes en la propiedad',
      'Tai nạn tại nhà',
    ),
    fire: t(
      '화재·전기·가스',
      'Fire, electricity and gas',
      '火災・電気・ガス',
      '火灾、电气与燃气',
      'Incendio, electricidad y gas',
      'Cháy, điện và khí đốt',
    ),
    defects: t(
      '시공 하자·보증',
      'Defects and warranties',
      '施工不良・保証',
      '施工缺陷与保修',
      'Defectos y garantías',
      'Lỗi thi công và bảo hành',
    ),
    work: t(
      '공사 계약·대금',
      'Contracts and payments',
      '工事契約・代金',
      '施工合同与款项',
      'Contratos y pagos',
      'Hợp đồng và thanh toán',
    ),
    hoa: t(
      '공용부·공동주택 관리',
      'Common areas and HOAs',
      '共用部・管理組合',
      '公共区域和物业管理',
      'Zonas comunes y comunidad',
      'Khu chung và ban quản lý',
    ),
    disclosure: t(
      '매매·중개 시 고지',
      'Property sale disclosures',
      '売買時の告知',
      '房屋买卖告知',
      'Información en la compraventa',
      'Thông tin mua bán nhà',
    ),
  }
  return {
    topics,
    KR: t('대한민국', 'South Korea', '韓国', '韩国', 'Corea del Sur', 'Hàn Quốc'),
    'US-CA': t(
      '미국 캘리포니아',
      'California, USA',
      '米国カリフォルニア州',
      '美国加州',
      'California, EE. UU.',
      'California, Hoa Kỳ',
    ),
    scope: t(
      '계약서나 관리규약에 적힌 수리 범위와 문제 위치를 대조해 보세요.',
      'Compare the location with the repair scope in your contract or building rules.',
      '問題の場所と契約・規約の修繕範囲を照合してください。',
      '对照合同或管理规定的维修范围和问题位置。',
      'Compara la ubicación con el alcance de las reparaciones del contrato o reglamento.',
      'Đối chiếu vị trí với phạm vi sửa chữa trong hợp đồng hoặc nội quy.',
    ),
    timeline: t(
      '처음 발견한 날과 알린 날, 답변받은 날을 순서대로 정리해 보세요.',
      'Compare the dates of discovery, notice and response.',
      '発見・連絡・回答の日付を整理してください。',
      '按时间整理发现、通知和回复日期。',
      'Ordena las fechas de detección, aviso y respuesta.',
      'Sắp xếp ngày phát hiện, thông báo và phản hồi.',
    ),
    records: t(
      '사진과 점검서에서 피해 위치와 원인이 각각 확인되는지 살펴보세요.',
      'Check which records show the damage and which establish its cause.',
      '写真や点検書で損傷箇所と原因を別々に確認してください。',
      '分别查看照片和检查报告能否证实损坏部位和原因。',
      'Revisa qué documentos prueban el daño y cuáles identifican la causa.',
      'Kiểm tra riêng bằng chứng về hư hại và nguyên nhân.',
    ),
  }
}

function Matches({ query }: { query: CaseQuery }) {
  const [offset, go] = useState(0)
  return <CasePage key={offset} query={{ ...query, offset }} go={go} />
}
function CasePage({ query, go }: { query: CaseQuery; go: (n: number) => void }) {
  const { t, retryLabel } = useLocale()
  const labels = useCaseLabels()
  const [result, setResult] = useState<CaseResult>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const run = useRef<AbortController | null>(null)
  const { jurisdiction, offset = 0 } = query
  async function load(review = false) {
    run.current?.abort()
    const current = new AbortController()
    run.current = current
    setError(false)
    setBusy(true)
    try {
      const body = await http<CaseResult>(
        'cases',
        { ...query, ...(review ? { review: true, consent: true } : {}) },
        current.signal,
      )
      if (!current.signal.aborted) setResult(body)
    } catch {
      if (!current.signal.aborted) setError(true)
    } finally {
      if (!current.signal.aborted) setBusy(false)
    }
  }
  useEffect(() => {
    void load()
    return () => run.current?.abort()
  }, [])
  const reviewed = result?.review
  const best = reviewed && result?.cases.find((c) => c.id === reviewed.id)
  return (
    <div className="lawResult" aria-live="polite" aria-busy={busy}>
      {busy && (
        <p>
          {t(
            '판례를 확인하고 있어요…',
            'Checking cases…',
            '裁判例を確認中…',
            '正在查找案例…',
            'Buscando casos…',
            'Đang tra cứu…',
          )}
        </p>
      )}
      {error && (
        <p>
          {t(
            '연결이나 이용 한도를 확인해 주세요.',
            'Check your connection or usage limit.',
            '接続と利用上限をご確認ください。',
            '请检查网络或用量限制。',
            'Verifica tu conexión o límite de uso.',
            'Kiểm tra kết nối hoặc giới hạn sử dụng.',
          )}{' '}
          <button type="button" onClick={() => load(!!result)}>
            {retryLabel}
          </button>
        </p>
      )}
      {result &&
        (!result.cases.length ? (
          <p>
            {t(
              '이 증상과 직접 맞는 판례를 찾지 못했어요.',
              'No direct match for this symptom.',
              '症状に直接合う裁判例はありません。',
              '没有找到直接匹配的案例。',
              'No se encontró una coincidencia directa.',
              'Không tìm thấy vụ việc phù hợp trực tiếp.',
            )}
          </p>
        ) : (
          <>
            <p className="lawCaution">
              {t(
                '비슷한 쟁점의 상가 사건이나 당사자 주장도 포함돼요. 현재 효력은 별도 확인이 필요해요. 책임과 비용은 계약과 지역 규정에 따라 달라져요.',
                'Historical examples may include commercial cases and allegations. Check current law, local rules and your contract before drawing conclusions.',
                '店舗の事例や当事者の主張を含む過去の資料です。現行法・地域の規則・契約をご確認ください。',
                '历史案例可能包含商业用房案件和当事人主张。请核对现行法律、当地规定和合同。',
                'Hay casos históricos de locales comerciales y alegaciones de las partes. Comprueba la ley vigente, las normas locales y el contrato.',
                'Có cả vụ việc cũ về mặt bằng kinh doanh và lời trình bày của các bên. Hãy kiểm tra luật hiện hành, quy định địa phương và hợp đồng.',
              )}
            </p>
            {best && reviewed && (
              <div className="lawAdvice">
                <strong>
                  {t(
                    'AI가 찾은 공통점',
                    'AI-selected passage',
                    'AIが選んだ箇所',
                    'AI 选取的片段',
                    'Pasaje elegido por IA',
                    'Đoạn do AI chọn',
                  )}{' '}
                  · {best.number}
                </strong>
                <blockquote lang={jurisdiction === 'KR' ? 'ko' : 'en'}>{reviewed.quote}</blockquote>
                <p>{labels[reviewed.check]}</p>
              </div>
            )}
            {reviewed === null && (
              <p>
                {t(
                  'AI가 인용할 만한 공통점을 확인하지 못했어요.',
                  'AI found no verifiable matching passage.',
                  'AIが該当箇所を確認できませんでした。',
                  'AI 未确认可引用的匹配片段。',
                  'La IA no pudo verificar una coincidencia.',
                  'AI không xác định được đoạn phù hợp.',
                )}
              </p>
            )}
            {result.cases.map((c) => (
              <details key={c.id} className="lawSource">
                <summary>
                  <span>
                    {c.number}
                    <small>
                      {c.court} · {c.date}
                      {c.locality === 'santa-clara'
                        ? ' · Santa Clara'
                        : c.locality === 'san-mateo'
                          ? ' · San Mateo'
                          : ''}
                    </small>
                  </span>
                  <ChevronDown size={17} />
                </summary>
                <div lang={jurisdiction === 'KR' ? 'ko' : 'en'}>
                  <b>{c.title}</b>
                  <small>{[c.source, c.section].filter(Boolean).join(' · ')}</small>
                  <blockquote>{c.excerpt}</blockquote>
                </div>
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  {t(
                    '판결문 열기',
                    'Open opinion',
                    '判決文を開く',
                    '阅读判决',
                    'Ver sentencia',
                    'Đọc bản án',
                  )}{' '}
                  <ExternalLink size={14} />
                </a>
              </details>
            ))}
            {result.total > 3 && (
              <div className="lawPager">
                <button type="button" disabled={busy || offset === 0} onClick={() => go(offset - 3)}>
                  {t('이전', 'Previous', '前へ', '上一页', 'Anterior', 'Trước')}
                </button>
                <span>
                  {offset + 1}–{offset + result.cases.length} / {result.total}
                </span>
                <button
                  type="button"
                  disabled={busy || offset + 3 >= result.total}
                  onClick={() => go(offset + 3)}
                >
                  {t('다음', 'Next', '次へ', '下一页', 'Siguiente', 'Tiếp')}
                </button>
              </div>
            )}
            {reviewed === undefined && !busy && !error && (
              <>
                <p>
                  {t(
                    '증상·쟁점 분류와 판례 발췌만 OpenAI로 보내요. 사진과 메모는 보내지 않아요.',
                    'Only symptom and issue tags and case excerpts go to OpenAI. Photos and notes stay out.',
                    '論点と裁判例の抜粋のみをOpenAIに送ります。',
                    '仅将争议类型和案例摘录发送至 OpenAI。',
                    'Solo se envían el tema y los extractos a OpenAI.',
                    'Chỉ gửi chủ đề và trích đoạn cho OpenAI.',
                  )}
                </p>
                <button className="lawAsk" type="button" onClick={() => load(true)}>
                  {t(
                    '동의하고 AI로 공통점 찾기',
                    'Agree and compare with AI',
                    '同意してAIで比較',
                    '同意并用 AI 比较',
                    'Aceptar y comparar con IA',
                    'Đồng ý và so sánh bằng AI',
                  )}
                </button>
              </>
            )}
          </>
        ))}
    </div>
  )
}

type RegionProps = { e: Entry; change: (patch: Partial<Entry>) => void }

export function CaseRegion({ e, change }: RegionProps) {
  const { country, t } = useLocale()
  const labels = useCaseLabels()
  const place = regionFor(e, country)
  if (country === 'KR') return <strong>{labels.KR}</strong>
  if (country && country !== 'US') return null
  return (
    <div
      className="lawScope"
      role="group"
      aria-label={t(
        '집이 있는 지역',
        'Property location',
        '物件の所在地',
        '房屋所在地',
        'Ubicación de la vivienda',
        'Nơi có nhà',
      )}
    >
      {(['KR', 'US-CA'] as CaseScope[])
        .filter((s) => !country || s === 'US-CA')
        .map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={place === s}
            onClick={() => change({ caseScope: place === s ? undefined : s })}
          >
            {labels[s]}
          </button>
        ))}
    </div>
  )
}

export function CaseNotes({ e, change }: RegionProps) {
  const { country, t } = useLocale()
  const labels = useCaseLabels()
  const suggested = suggestCase(getTrade(e.kind, e.answer), e.note, e.advice?.topic)
  const [open, toggle] = useState(false)
  const place = regionFor(e, country)
  const [selection, set] = useState<'' | Issue>('')
  if (country && country !== 'KR' && country !== 'US') return null
  const issue = selection || suggested?.issue
  const specific = selection ? undefined : suggested?.specific
  const topicLabel = t(
    '어떤 문제인가요?',
    'Choose an issue',
    '問題を選択',
    '选择问题',
    'Elige un tema',
    'Chọn vấn đề',
  )
  return (
    <details className="moreHelp lawNotes" onToggle={(ev) => toggle(ev.currentTarget.open)}>
      <summary>
        <Scale size={19} />
        {t(
          '비슷한 판례 보기',
          'Related court cases',
          '関連する裁判例',
          '查看类似判例',
          'Ver casos similares',
          'Xem vụ việc tương tự',
        )}
        <ChevronDown size={18} />
      </summary>
      {open && (
        <div className="lawBody">
          <CaseRegion e={e} change={change} />
          {place && (
            <>
              <select
                aria-label={topicLabel}
                value={selection}
                onChange={(ev) => set(ev.target.value as Issue | '')}
              >
                <option value="">
                  {suggested
                    ? labels.topics[suggested.issue] +
                      ' · ' +
                      t('증상 기준', 'From symptoms', '症状から', '按症状', 'Por síntoma', 'Theo triệu chứng')
                    : topicLabel}
                </option>
                {issues.map((key) => (
                  <option key={key} value={key}>
                    {labels.topics[key]}
                  </option>
                ))}
              </select>
              {issue && (
                <Matches
                  query={{ jurisdiction: place, issue, specific, facts: suggested?.facts }}
                  key={[place, issue, specific].join(':')}
                />
              )}
            </>
          )}
        </div>
      )}
    </details>
  )
}
