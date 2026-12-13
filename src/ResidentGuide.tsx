import { useState } from 'react'
import { ChevronDown, ExternalLink, MessageSquareText, Scale } from 'lucide-react'
import { CaseRegion } from './CaseNotes'
import { useLocale } from './locale'
import type { Entry } from './state'
import { planForResident, type Cause, type Recipient, type ResidentPlan } from './residentPlan'
import { causeText, contactText, payerText, proofText, routeText } from './residentWords'
import { bases } from './residentBasis'
import sources from './residentSources.json'

type Props = { e: Entry; change: (patch: Partial<Entry>) => void; contact: (to: Recipient) => void }

function Reference({ e, change, plan }: Omit<Props, 'contact'> & { plan: ResidentPlan }) {
  const { t, country } = useLocale()
  const basis = plan.basis && bases[plan.basis]
  const selectable = !country || country === 'US'
  return (
    <div className="residentReference">
      {selectable && (
        <span>
          {t(
            '집이 있는 지역의 근거 보기',
            'Check the rules where the home is',
            '物件所在地の根拠を確認',
            '查看房屋所在地的依据',
            'Consultar las normas del lugar',
            'Xem căn cứ nơi có nhà',
          )}
        </span>
      )}
      <CaseRegion e={e} change={change} />
      <div aria-live="polite">
        {basis && (
          <>
            <p>{t(...basis.text)}</p>
            <div className="residentLinks">
              {basis.ids.map((id) => {
                const c = sources[id as keyof typeof sources]
                return (
                  <a
                    href={c.url}
                    key={id}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={c.court + ' · ' + c.date}
                  >
                    {c.number} <ExternalLink size={13} aria-hidden />
                  </a>
                )
              })}
              <a href={basis.url} target="_blank" rel="noopener noreferrer">
                {basis.source} <ExternalLink size={13} aria-hidden />
              </a>
            </div>
          </>
        )}
        <small>
          {basis
            ? t(
                '참고용 안내예요. 실제 부담은 원인과 계약, 지역 규정에 따라 달라져요.',
                'General guidance. Costs depend on the facts, agreement and local rules.',
                '参考情報です。負担は原因・契約・地域の規則で変わります。',
                '仅供参考。实际责任取决于原因、合同及当地规定。',
                'Orientación general. Depende de los hechos, el contrato y la normativa local.',
                'Chỉ để tham khảo. Chi phí tùy nguyên nhân, hợp đồng và quy định địa phương.',
              )
            : t(
                '일반적인 대응 순서예요. 계약과 현지 규정을 확인하세요.',
                'General steps only. Check your agreement and local rules.',
                '一般的な手順です。契約と地域の規則を確認してください。',
                '仅为一般步骤。请核对合同和当地规定。',
                'Son pasos generales. Revisa tu contrato y la normativa local.',
                'Đây là hướng dẫn chung. Hãy kiểm tra hợp đồng và quy định địa phương.',
              )}
        </small>
      </div>
    </div>
  )
}

function FollowUp({ plan }: { plan: ResidentPlan }) {
  const { t } = useLocale()
  const { place, role, issue } = plan
  return (
    <div className="residentFollow">
      <strong>
        {t('답이 없으면', 'No reply?', '返答がない場合', '若未回复', 'Si no responden', 'Nếu chưa có hồi âm')}
      </strong>{' '}
      {t(
        '처음 보낸 문자와 답변을 보관하고, 접수 날짜를 적어 다시 요청하세요.',
        'Save the conversation. Follow up in writing with the date you first reported it.',
        'やり取りを保存し、最初の連絡日を添えて再度依頼してください。',
        '保留往来记录，写明首次报修日期再联系。',
        'Guarda los mensajes. Reitera la solicitud con la fecha del primer aviso.',
        'Lưu tin nhắn và nhắc lại bằng văn bản kèm ngày báo lần đầu.',
      )}
      {place === 'KR' && issue === 'noise' ? (
        <a
          href="https://floor.noiseinfo.or.kr/floornoise/home/notice/faq.do"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(
            '층간소음 이웃사이센터',
            'Noise mediation',
            '騒音相談',
            '邻里噪声调解',
            'Mediación por ruido',
            'Hòa giải tiếng ồn',
          )}{' '}
          ↗
        </a>
      ) : place === 'KR' && role !== 'owner' ? (
        <a
          href="https://www.hldcc.or.kr/hp/dar/dispArrGuidanceDetail.do"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(
            '주택임대차분쟁조정위원회',
            'Housing lease mediation',
            '住宅賃貸借紛争調停',
            '租房纠纷调解',
            'Mediación del alquiler',
            'Hòa giải tranh chấp thuê nhà',
          )}{' '}
          ↗
        </a>
      ) : place === 'US-CA' && role !== 'owner' ? (
        <a href="https://oag.ca.gov/tenants" target="_blank" rel="noopener noreferrer">
          {t(
            '캘리포니아 세입자 지원',
            'California tenant help',
            'カリフォルニア州の借主支援',
            '加州租客帮助',
            'Ayuda al inquilino en California',
            'Hỗ trợ người thuê ở California',
          )}{' '}
          ↗
        </a>
      ) : null}
    </div>
  )
}

export function ResidentGuide({ e, change, contact }: Props) {
  const { country, t } = useLocale()
  const [open, setOpen] = useState(false)
  const plan = planForResident(e, country)
  const { role, cause, causes, payer, issue, proof, recipients, route } = plan
  const checked = proof.filter((key) => e.residentProof?.includes(key))
  const options = {
    tenant: t('세입자', 'I rent', '賃貸', '租客', 'Alquilo', 'Thuê nhà'),
    owner: t('자가 거주', 'I own', '持ち家', '自住业主', 'Casa propia', 'Nhà riêng'),
  }
  return (
    <section className="residentGuide" data-open={open}>
      <button
        className="residentToggle"
        type="button"
        aria-expanded={open}
        aria-controls="resident-detail"
        onClick={(ev) => {
          const button = ev.currentTarget
          setOpen(!open)
          if (!open && button.getBoundingClientRect().top > window.innerHeight * 0.28) {
            requestAnimationFrame(() => button.scrollIntoView({ block: 'start' }))
          }
        }}
      >
        <strong>
          <Scale size={19} aria-hidden />
          {issue === 'noise'
            ? t(
                '누구에게 알릴까요?',
                'Who should I tell?',
                'どこに相談する？',
                '应该向谁反映？',
                '¿A quién aviso?',
                'Nên báo cho ai?',
              )
            : issue === 'deposit'
              ? t(
                  '보증금에서 빼도 되나요?',
                  'Can this come out of my deposit?',
                  '敷金から引ける？',
                  '可以扣押金吗？',
                  '¿Pueden descontarlo de la fianza?',
                  'Có thể trừ vào tiền cọc không?',
                )
              : t(
                  '수리비는 누가 내나요?',
                  'Who pays for repairs?',
                  '修理費は誰が払う？',
                  '谁承担维修费？',
                  '¿Quién paga la reparación?',
                  'Ai trả phí sửa chữa?',
                )}
        </strong>
        <span className="payer" aria-live="polite">
          {t(...payerText[payer])}
        </span>
        <span className="residentMore">
          {open
            ? t('접기', 'Show less', '閉じる', '收起', 'Ver menos', 'Thu gọn')
            : t(
                '증거와 연락 순서 보기',
                'Evidence and whom to contact',
                '証拠と連絡の手順',
                '查看证据和联系步骤',
                'Pruebas y pasos de contacto',
                'Bằng chứng và thứ tự liên hệ',
              )}{' '}
          <ChevronDown size={17} aria-hidden />
        </span>
      </button>
      <div id="resident-detail" hidden={!open}>
        {issue !== 'deposit' && (
          <div className="residentPick">
            <div
              className="residentRole"
              role="group"
              aria-label={t(
                '거주 형태 선택',
                'Housing status',
                '居住形態',
                '居住身份',
                'Tipo de vivienda',
                'Hình thức ở',
              )}
            >
              {(['tenant', 'owner'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={role === r}
                  onClick={() => change({ residentRole: role === r ? undefined : r })}
                >
                  {options[r]}
                </button>
              ))}
            </div>
            {!!causes.length && (
              <label>
                {t(
                  '확인된 원인',
                  'Confirmed cause',
                  '確認済みの原因',
                  '已确认原因',
                  'Causa confirmada',
                  'Nguyên nhân đã xác nhận',
                )}
                <select value={cause} onChange={(ev) => change({ repairCause: ev.target.value as Cause })}>
                  {causes.map((c) => (
                    <option value={c} key={c}>
                      {t(...causeText[c])}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
        <div className="residentSteps">
          <h3>
            {t(
              '챙길 증거',
              'Evidence to keep',
              '残す証拠',
              '保留证据',
              'Pruebas que guardar',
              'Bằng chứng cần giữ',
            )}{' '}
            <span>
              {checked.length} / {proof.length}
            </span>
          </h3>
          {proof.map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={checked.includes(key)}
                onChange={(ev) =>
                  change({
                    residentProof: ev.target.checked ? [...checked, key] : checked.filter((k) => k !== key),
                  })
                }
              />
              <span>{t(...proofText[key])}</span>
            </label>
          ))}
          {checked.length > 0 && (
            <small>
              {t(
                '체크한 항목은 위쪽 ‘기록 저장’을 누르면 이 기기에 남아요.',
                'Use Save at the top to keep your checklist on this device.',
                '上の保存ボタンでチェックを端末に残せます。',
                '点击顶部的保存按钮，将勾选记录保留在本机。',
                'Usa Guardar arriba para conservar esta lista en el dispositivo.',
                'Nhấn Lưu ở trên để giữ danh sách trên thiết bị này.',
              )}
            </small>
          )}
        </div>
        <div className="residentContact">
          <h3>
            {t(
              '이렇게 연락하세요',
              'Who to contact',
              '連絡の手順',
              '联系步骤',
              'A quién avisar',
              'Cách liên hệ',
            )}
          </h3>
          <p>{t(...routeText[route])}</p>
          <div>
            {recipients.map((to) => (
              <button type="button" key={to} data-recipient={to} onClick={() => contact(to)}>
                <MessageSquareText size={16} aria-hidden />
                {t(...contactText[to])}
              </button>
            ))}
          </div>
          <FollowUp plan={plan} />
        </div>
        <Reference e={e} change={change} plan={plan} />
      </div>
    </section>
  )
}
