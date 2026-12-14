import { Locate } from './Locate'
import { UsPrice } from './UsPrice'
import { usState } from './geo'
import { getTrade } from './guide'
import { usCosts } from './usCosts'
import { useEffect, useState } from 'react'
import { ExternalLink, MessageSquareText, Scale } from 'lucide-react'
import { CaseRegion, useCaseLabels } from './CaseNotes'
import { useLocale, type Words } from './locale'
import { type CaseResult } from './caseQuery'
import { guideRequest } from './resultGuide'
import { planForResident, type Recipient, type ResidentPlan } from './residentPlan'
import { contactText, proofText } from './residentWords'
import { bases } from './residentBasis'
import sources from './residentSources.json'
import { standalone } from './standalone'
import { http, type Entry } from './state'

type Props = { e: Entry; change: (patch: Partial<Entry>) => void; contact: (to: Recipient) => void }
const explanations: Record<string, Words> = {
  'kr-242117': [
    '이 사건에서는 위층 욕실의 낡은 배관이 원인이었어요. 우리 집도 물이 샌 지점과 배관을 누가 관리하는지 점검서에 적어 달라고 하세요.',
    'In this case an aging pipe in the upstairs bathroom caused the leak. Ask the inspector to record the source and who maintains that pipe in your building.',
    'この事例の原因は上階の浴室の老朽配管でした。漏水箇所と配管の管理者を点検書に記載してもらいましょう。',
    '此案漏水源自楼上浴室的老旧管道。请检查人员写明你家漏水源头和管道管理方。',
    'En este caso falló una tubería antigua del baño de arriba. Pide que el informe identifique el origen de tu fuga y quién mantiene la tubería.',
    'Vụ này do ống cũ trong phòng tắm tầng trên. Hãy yêu cầu ghi rõ điểm rò và bên quản lý đường ống trong biên bản kiểm tra.',
  ],
  'kr-212189': [
    '이 사건은 공용 외벽에서 들어온 빗물이 아래층 천장에 번졌어요. 위층 배관과 외벽을 함께 점검해 달라고 하세요.',
    'Rain entered through a shared exterior wall and reached the ceiling below. Ask management to check the exterior wall as well as upstairs pipes.',
    'この事例では共用外壁から雨水が入りました。上階の配管と外壁の両方の点検を依頼しましょう。',
    '此案中雨水从公共外墙渗到楼下天花板。请物业一并检查外墙和楼上管道。',
    'La lluvia entró por la fachada común y llegó al techo de abajo. Pide revisar la fachada y las tuberías del piso superior.',
    'Nước mưa thấm qua tường chung xuống trần tầng dưới. Hãy đề nghị kiểm tra cả tường ngoài và ống tầng trên.',
  ],
}

// Only describe a detail present in the selected passage. These prompts invite
// a check, without inferring that an allegation was established by the court.
function specificStep(quote: string, issue: ResidentPlan['issue']): Words | undefined {
  if (issue === 'leak' && /배관|pipe|plumbing/i.test(quote))
    return [
      '이 판결문에는 배관 문제가 나와요. 관리실에 물이 처음 샌 곳과 피해 범위를 따로 기록해 달라고 하세요.',
      'This case mentions plumbing. Ask your property manager to document both the source of the leak and the damage it caused.',
      '配管に言及した事例です。漏水源と被害範囲を分けて記録するよう管理者に依頼してください。',
      '这段判例提到管道问题。请物业分别记录漏水源头和受损范围。',
      'El texto menciona tuberías. Pide a la administración que distinga el origen de la fuga de los daños causados.',
      'Đoạn trích nhắc đến đường ống. Hãy đề nghị quản lý ghi riêng nơi bắt đầu rò nước và phạm vi thiệt hại.',
    ]
  if (issue === 'deposit' && /공제|차감|deduct|retained|accounting/i.test(quote))
    return [
      '이 사건에서도 보증금에서 뺀 금액이 쟁점이었어요. 공제 항목별로 이유와 금액을 요청하고 입주 당시 기록과 대조하세요.',
      'This case involved money withheld from a deposit. Ask for the reason and amount for each charge and compare it with your move-in records.',
      '敷金の控除が問題になった例です。項目別の理由と金額を聞き、入居記録と照合してください。',
      '此案涉及押金扣款。请逐项索取扣款原因和金额，并与入住记录核对。',
      'El caso trata de retenciones de la fianza. Pide el motivo y el importe de cada cargo y compáralos con el registro de entrada.',
      'Vụ này liên quan đến khấu trừ tiền cọc. Hãy xin lý do và số tiền từng khoản rồi đối chiếu hồ sơ nhận nhà.',
    ]
  if (issue === 'noise' && /층간소음|nois|vibration/i.test(quote))
    return [
      '소음이 언급된 사례예요. 언제, 어디서, 얼마나 오래 들렸는지 기록해 관리실에 확인을 요청하세요.',
      'This passage mentions noise. Record when and where you heard it and for how long, then ask management to investigate.',
      '騒音に触れた事例です。日時、場所、長さを記録し、管理者に調査を依頼しましょう。',
      '此段提到噪声。记下时间、地点和持续时长，请物业调查。',
      'Se menciona ruido. Anota cuándo, dónde y cuánto duró y pide que lo investiguen.',
      'Đoạn trích nhắc đến tiếng ồn. Ghi giờ, nơi và thời lượng rồi yêu cầu quản lý kiểm tra.',
    ]
  if (issue === 'drain' && /역류|back[ -]?up|overflow/i.test(quote))
    return [
      '이 사례에는 역류나 넘침이 등장해요. 현재 막힌 곳이 한 곳인지 여러 곳인지 알려 배관 점검 범위를 정하세요.',
      'This case mentions a backup or overflow. Report how many drains are affected so the inspector can narrow down the blockage.',
      '逆流やあふれに触れた事例です。詰まっている場所の数を伝え、点検範囲を決めましょう。',
      '此案提到倒灌或溢水。告知出现问题的排水口数量，以便确定检查范围。',
      'Se menciona reflujo o desbordamiento. Indica cuántos desagües fallan para orientar la inspección.',
      'Vụ này có nhắc tới trào ngược hoặc tràn nước. Báo số chỗ bị tắc để xác định phạm vi kiểm tra.',
    ]
  if ((issue === 'finish' || issue === 'other') && /수선|repair|habitability/i.test(quote))
    return [
      '수리 범위를 검토할 때 참고할 사례예요. 세입자라면 손상 범위와 생활에 생긴 불편을 구분해 집주인에게 알리세요.',
      'This passage concerns the scope of repairs. If renting, describe the damage and how it affects daily use separately to your landlord.',
      '修繕範囲に関する事例です。賃貸なら損傷範囲と生活への影響を分けて大家さんに伝えましょう。',
      '此段涉及维修范围。租户可分别说明损坏范围和对日常使用的影响。',
      'El texto trata del alcance de las reparaciones. Si alquilas, explica al propietario los daños y cómo afectan al uso diario.',
      'Đoạn này liên quan đến phạm vi sửa chữa. Nếu thuê, báo riêng mức hư hại và ảnh hưởng đến sinh hoạt cho chủ nhà.',
    ]
}

// A reviewed citation always comes from the server's own collection. The model
// chooses a passage and a verification task, never the wording of a legal duty.
function CaseReason({ result, plan }: { result: CaseResult; plan: ResidentPlan }) {
  const { t } = useLocale()
  const labels = useCaseLabels()
  const match = result.review
  const source = match && result.cases.find((c) => c.id === match.id)
  if (!match || !source || !source.excerpt.includes(match.quote)) return null
  const basis = plan.basis && bases[plan.basis]
  const reason =
    explanations[source.id] ??
    (basis && basis.ids.length === 1 && basis.ids[0] === source.id
      ? basis.text
      : specificStep(match.quote, plan.issue))
  const proof =
    plan.proof[
      match.check === 'timeline'
        ? 0
        : match.check === 'scope'
          ? 1
          : plan.issue === 'deposit' || plan.issue === 'finish' || plan.issue === 'noise'
            ? 2
            : 1
    ]
  return (
    <>
      <div className="guideSource">
        <Scale size={16} aria-hidden />
        <strong>
          {t(
            'AI가 대조한 판례',
            'AI case match',
            'AI判例照合',
            'AI 匹配案例',
            'Caso comparado por IA',
            'Án lệ AI đối chiếu',
          )}
        </strong>
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          {source.number} <ExternalLink size={13} />
        </a>
      </div>
      <p>
        {reason ? (
          t(...reason)
        ) : (
          <>
            {labels.topics[result.issue]} · {labels[match.check]}
          </>
        )}
      </p>
      <div className="guideProof">
        <b>{t('챙길 자료', 'Records to keep', '残す資料', '保留材料', 'Guarda', 'Cần giữ')}</b> ·{' '}
        {t(...proofText[proof])}
      </div>
      <details>
        <summary>
          {t(
            '인용문과 판단 한계',
            'Read the excerpt and its limits',
            '引用と注意点',
            '引文与限制',
            'Extracto y límites',
            'Trích dẫn và giới hạn',
          )}
        </summary>
        <small>
          {source.court} · {source.date}
        </small>
        <blockquote lang={result.jurisdiction === 'KR' ? 'ko' : 'en'}>{match.quote}</blockquote>
        <small>
          {t(
            '당사자 주장도 포함될 수 있어요. 이 판례만으로 내 책임이나 비용이 정해지지는 않아요.',
            'Passages may include allegations. This case alone cannot establish responsibility or costs for your home.',
            '当事者の主張を含む場合があります。この判例だけで責任や費用は決まりません。',
            '引文可能包含当事人主张。此案不能单独决定你的责任或费用。',
            'El extracto puede incluir alegaciones. Este caso no determina tu responsabilidad ni el coste.',
            'Trích đoạn có thể gồm lời trình bày của các bên. Vụ này không tự quyết định trách nhiệm hay chi phí của bạn.',
          )}
        </small>
      </details>
    </>
  )
}

const cache = new Map<string, { expires: number; value: CaseResult }>()
function Comparison({ query, plan }: { query: string; plan: ResidentPlan }) {
  const { t } = useLocale()
  const [result, setResult] = useState<CaseResult | null>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const hit = cache.get(query)
    if (hit && hit.expires > Date.now()) {
      setResult(hit.value)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void http<CaseResult>('cases', JSON.parse(query), controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return
          if (cache.size >= 48) cache.delete(cache.keys().next().value!)
          cache.set(query, { value: data, expires: Date.now() + 30 * 60 * 1000 })
          setResult(data)
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult(null)
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, attempt])
  const basis = plan.basis && bases[plan.basis]
  if (result === undefined)
    return (
      <span className="guideLoading">
        {t(
          '관련 판례를 비교하고 있어요…',
          'Comparing relevant cases…',
          '関連判例を照合中…',
          '正在比对相关案例…',
          'Comparando casos…',
          'Đang đối chiếu vụ việc…',
        )}
      </span>
    )
  if (result?.review) return <CaseReason plan={plan} result={result} />
  return (
    <>
      <small>
        {result === null
          ? t(
              'AI 대조를 마치지 못했어요.',
              'AI comparison unavailable.',
              'AI照合ができませんでした。',
              'AI 比对暂不可用。',
              'Comparación con IA no disponible.',
              'Chưa thể đối chiếu bằng AI.',
            )
          : t(
              '직접 비교할 판례를 확인하지 못했어요.',
              'No close case could be verified.',
              '類似判例は確認できませんでした。',
              '未找到可验证的相似案例。',
              'No se pudo verificar un caso similar.',
              'Chưa xác nhận được vụ tương tự.',
            )}
        {result === null && (
          <button
            type="button"
            className="guideRetry"
            onClick={() => {
              setResult(undefined)
              retry((n) => n + 1)
            }}
          >
            {t('다시 비교', 'Retry comparison', '再照合', '重新对比', 'Volver a comparar', 'So sánh lại')}
          </button>
        )}
      </small>
      {basis && (
        <>
          <strong>
            {t(
              '일반 참고 자료',
              'General reference',
              '一般参考資料',
              '一般参考',
              'Referencia general',
              'Tài liệu tham khảo',
            )}
          </strong>
          <p>{t(...basis.text)}</p>
          <div className="guideSource">
            {basis.ids.map((id) => {
              const c = sources[id as keyof typeof sources]
              return (
                <a key={id} href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.number} ↗
                </a>
              )
            })}
            <a href={basis.url} target="_blank" rel="noopener noreferrer">
              {basis.source} ↗
            </a>
          </div>
        </>
      )}
    </>
  )
}

export function NextAction({ e, change, contact }: Props) {
  const { t, country, region, lang, openSettings } = useLocale()
  const plan = planForResident(e, country)
  const to = plan.recipients[0]
  const trade = getTrade(e.kind, e.answer)
  const showPrice =
    country === 'US' &&
    plan.issue !== 'deposit' &&
    !!usCosts(trade, trade === e.kind ? e.answer : 1, lang).length
  const askRegion =
    !(country === 'US' && usState(region)) &&
    !plan.place &&
    (!country || country === 'US') &&
    !!guideRequest(e, 'KR')
  const query = guideRequest(e, country)
  const key = query && JSON.stringify(query)
  const labels = useCaseLabels()
  return (
    <>
      <div className="guideActions noPrint">
        <button className="btn" type="button" onClick={() => contact(to)}>
          <MessageSquareText size={17} aria-hidden />
          {t(...contactText[to])}
        </button>
        {plan.route === 'either' && (
          <button className="btn secondary" type="button" onClick={() => contact('provider')}>
            {t(...contactText.provider)}
          </button>
        )}
      </div>
      {showPrice ? (
        <UsPrice kind={trade} answer={trade === e.kind ? e.answer : 1} brief />
      ) : !country || (country === 'US' && !region) ? (
        <Locate />
      ) : (
        <Locate compact />
      )}
      {!standalone && (askRegion || key) && (
        <div className="guideMatch" aria-live="polite">
          {askRegion && (
            <>
              <strong>
                {t(
                  '집이 있는 곳을 누르면 판례를 비교해요',
                  'Choose the home’s location to compare cases',
                  '住まいの地域を選ぶと判例を照合します',
                  '选择住房所在地，自动比对案例',
                  'Elige dónde está la vivienda para comparar casos',
                  'Chọn nơi ở để đối chiếu vụ việc',
                )}
              </strong>
              <CaseRegion e={e} change={change} />
              <small>
                {t(
                  '다음에도 이 집에 같은 지역을 적용해요.',
                  'We’ll remember this location for this home.',
                  '次回もこの家の地域を使用します。',
                  '下次会记住该住房的地区。',
                  'Recordaremos la región de esta vivienda.',
                  'Sẽ ghi nhớ khu vực cho nhà này.',
                )}
              </small>
            </>
          )}
          {key && (
            <>
              <Comparison key={key} query={key} plan={plan} />
              {country !== 'KR' && !region && (
                <button type="button" className="guideRegion" onClick={openSettings}>
                  {labels[plan.place!]} · {t('변경', 'Change', '変更', '更改', 'Cambiar', 'Đổi')}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}
