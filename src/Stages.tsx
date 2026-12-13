import { useState } from 'react'
import { Check, History, ListChecks } from 'lucide-react'
import { useLocale, amount, translator, type Lang } from './locale'
import { guideFor } from './guideLocale'
import { restorationSteps, ticketTotal, type Stage, type Room } from './workModel'
import { labels } from './workText'

export function stageTitle(step: Stage, lang: Lang) {
  const t = translator(lang)
  return {
    inspect: t('원인 점검', 'Inspection', '原因調査', '原因排查', 'Inspección', 'Kiểm tra'),
    repair: t('수리', 'Repair', '修理', '维修', 'Reparación', 'Sửa chữa'),
    dry: t('건조 확인', 'Drying check', '乾燥確認', '干燥检查', 'Comprobar secado', 'Kiểm tra độ khô'),
    restore: t(
      '마감 복구',
      'Restore finishes',
      '仕上げ復旧',
      '表面修复',
      'Restaurar acabados',
      'Phục hồi bề mặt',
    ),
  }[step]
}

type Props = {
  room: Room
  save: (action: string, payload: unknown, after?: () => void) => void
  busy: boolean
}

function Plan({ room, save, busy }: Props) {
  const { t, lang } = useLocale()
  const w = room.ticket
  const [selected, choose] = useState<Stage[]>(
    () => w.plan ?? (['leak', 'moisture'].includes(w.kind) ? [...restorationSteps] : ['inspect', 'repair']),
  )
  const [editing, setEditing] = useState(false)
  const finish = (steps: Stage[]) => save('plan', steps, () => setEditing(false))
  return (
    <details
      className="workCard panel stagePicker"
      open={editing}
      onToggle={(e) => setEditing(e.currentTarget.open)}
    >
      <summary>
        <ListChecks size={19} aria-hidden />
        {w.plan
          ? t('순서 변경', 'Edit stages', '工程を変更', '更改步骤', 'Cambiar etapas', 'Đổi các bước')
          : t(
              '여러 업체가 필요한가요?',
              'Need more than one contractor?',
              '複数の業者が必要ですか？',
              '需要多家维修商吗？',
              '¿Necesitas a varios profesionales?',
              'Bạn cần nhiều thợ khác nhau?',
            )}
      </summary>
      <p>
        {t(
          '두 단계 이상 고르세요. 입주자가 각 단계의 결과를 확인하면 다음 업체를 초대할 수 있어요.',
          'Pick at least two steps. After the resident confirms each one, invite a contractor for the next step.',
          '2段階以上を選びます。入居者が各段階を確認すると次の業者を招待できます。',
          '至少选择两步。住户确认每一步后，可邀请下一位维修商。',
          'Elige dos o más etapas. Tras la confirmación del residente en cada una, invita al siguiente profesional.',
          'Chọn ít nhất hai bước. Sau khi cư dân xác nhận từng bước, bạn có thể mời thợ cho bước tiếp theo.',
        )}
      </p>
      <div className="stageChoices">
        {restorationSteps.map((step) => {
          const on = selected.includes(step)
          return (
            <button
              type="button"
              key={step}
              aria-pressed={on}
              disabled={busy}
              onClick={() =>
                choose(restorationSteps.filter((item) => (item === step ? !on : selected.includes(item))))
              }
            >
              {on && <Check aria-hidden size={15} />}
              {stageTitle(step, lang)}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="btn"
        disabled={busy || selected.length < 2}
        onClick={() => finish(selected)}
      >
        {t(
          '선택한 순서로 진행',
          'Use these steps',
          'この順序で進める',
          '按这些步骤进行',
          'Usar estas etapas',
          'Dùng các bước này',
        )}
      </button>
      {w.plan && (
        <button type="button" className="link" disabled={busy} onClick={() => finish([])}>
          {t(
            '한 업체에 모두 맡기기',
            'Use one contractor',
            '1社にまとめる',
            '交给一家维修商',
            'Usar un solo profesional',
            'Giao cho một bên',
          )}
        </button>
      )}
    </details>
  )
}

export function Stages(props: Props) {
  const {
    ticket: w,
    access: { role },
  } = props.room
  const { lang, t } = useLocale()
  const l = labels(lang)
  const index = w.stage ?? 0
  const canPlan = role !== 'tech' && w.status === 'open' && !index && !w.bids.length && !w.history?.length
  const bid = w.bids.find((b) => b.id === w.selected)
  const recheck = w.confirmed === false && !w.visit
  const showHistory = !!w.history?.length && role !== 'tech'
  if (!w.plan && !showHistory && !recheck) return canPlan ? <Plan {...props} /> : null
  return (
    <>
      <section className="workCard panel stageProgress">
        <div className="wRow">
          <h2>
            {w.plan
              ? index + 1 + ' / ' + w.plan.length + ' · ' + stageTitle(w.plan[index], lang)
              : guideFor(w.kind, lang).name}
          </h2>
          {recheck && <b className="wState">{l.reopen}</b>}
          {bid && (
            <b>
              {bid.name} · {bid.date}
            </b>
          )}
        </div>
        {w.plan && (
          <ol aria-label={t('작업 순서', 'Stages', '工程', '步骤', 'Etapas', 'Các bước')}>
            {w.plan.map((step, i) => {
              const done = i < index || w.status === 'closed'
              return (
                <li
                  key={step}
                  aria-current={i === index && !done ? 'step' : undefined}
                  className={done ? 'stageDone' : ''}
                >
                  <span>{done ? <Check size={14} aria-label={l.closed} /> : i + 1}</span>
                  {stageTitle(step, lang)}
                </li>
              )
            })}
          </ol>
        )}
        {role !== 'tech' && w.status === 'open' && w.plan && (
          <p>
            {t(
              '아래에서 이번 단계의 업체 링크를 복사해 전달하세요. 이전 단계의 링크는 사용할 수 없어요.',
              'Share a fresh contractor link below for this step. Earlier stage links have expired.',
              '下の業者用リンクをこの工程の担当者に共有します。前の工程のリンクは無効です。',
              '请在下方复制本步骤的维修商链接。上一步的链接已失效。',
              'Comparte el enlace de abajo con el profesional de esta etapa. Los anteriores han caducado.',
              'Chia sẻ liên kết thợ bên dưới cho bước này. Các liên kết của bước trước đã hết hạn.',
            )}
          </p>
        )}
        {showHistory && (
          <>
            <div className="wRow">
              <span>
                {t(
                  '누적 금액 · 재점검 전 금액 제외',
                  'Total excluding replaced reports',
                  '累計額（再点検前を除く）',
                  '累计金额（不含复查前金额）',
                  'Total sin informes sustituidos',
                  'Tổng không gồm báo cáo bị thay thế',
                )}
              </span>
              <strong>{amount(ticketTotal(w), w.currency, lang)}</strong>
            </div>
            <details>
              <summary>
                <History size={17} aria-hidden />
                {t(
                  '이전 방문 기록',
                  'Earlier visits',
                  '過去の訪問',
                  '过往上门记录',
                  'Visitas anteriores',
                  'Những lần đến trước',
                )}{' '}
                · {w.history!.length}
              </summary>
              {w.history!.map((item, i) => (
                <article key={i}>
                  <div className="wRow">
                    <b>
                      {stageTitle(item.step, lang)} · {item.provider?.name || l.tech}
                    </b>
                    <span>{item.confirmed ? l.confirm : l.reopen}</span>
                  </div>
                  <small>
                    {new Date(item.at).toLocaleString(lang)} · {guideFor(item.visit.trade, lang).name}
                  </small>
                  <p>{item.visit.cause}</p>
                  <p>{item.visit.fix}</p>
                  <span>
                    {item.confirmed ? l.total : l.amount} · {amount(item.visit.total, w.currency, lang)}
                  </span>
                </article>
              ))}
            </details>
          </>
        )}
      </section>
      {canPlan && <Plan {...props} />}
    </>
  )
}
