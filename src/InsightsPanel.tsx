import { useEffect, useState } from 'react'
import { ChartNoAxesColumn, RefreshCw } from 'lucide-react'
import { useLocale, tag, type Lang } from './locale'
import { choices, steps, type InsightSummary } from './insightModel'
import { labels } from './workText'

export function Insights({ code }: { code: string }) {
  const { t, lang } = useLocale()
  const [open, setOpen] = useState(false)
  const [period, setPeriod] = useState(7)
  const [version, refresh] = useState(0)
  const [data, setData] = useState<InsightSummary | null>()
  const words = labels(lang)
  useEffect(() => {
    if (!open || !code) return
    const request = new AbortController()
    const timer = setTimeout(() => request.abort('timeout'), 15000)
    let active = true
    fetch('/api/work', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'insights', auth: code, payload: period }),
      signal: request.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Error()
        return response.json() as Promise<InsightSummary>
      })
      .then((summary) => {
        if (active) setData(summary)
      })
      .catch(() => {
        if (active) setData(null)
      })
      .finally(() => clearTimeout(timer))
    return () => {
      active = false
      clearTimeout(timer)
      request.abort()
    }
  }, [open, code, period, version])

  const stepLabels = {
    visit: t('홈 방문', 'Home visits', 'ホーム訪問', '首页访问', 'Visitas al inicio', 'Mở trang chủ'),
    shown: t('체험 화면 노출', 'Demo shown', 'デモ表示', '显示演示', 'Demo visible', 'Hiện bản thử'),
    start: t('체험 시작', 'Demo started', 'デモ開始', '开始体验', 'Demo iniciada', 'Bắt đầu thử'),
    inbox: t(
      '관리실 접수함',
      'Manager inbox',
      '管理会社の受信箱',
      '物业收件箱',
      'Buzón de gestión',
      'Hộp thư quản lý',
    ),
    assigned: t('업체 배정', 'Team assigned', '業者手配', '已指派', 'Equipo asignado', 'Đã giao đội'),
    closed: t(
      '해결 확인',
      'Resolution confirmed',
      '解決確認',
      '确认解决',
      'Solución confirmada',
      'Xác nhận đã sửa',
    ),
  }
  const feedbackLabels = {
    ready: t(
      '바로 출동 가능',
      'Ready to dispatch',
      'すぐ手配可能',
      '可直接派工',
      'Listo para enviar',
      'Có thể cử thợ',
    ),
    access: t('출입 방법', 'Unit access', '入室方法', '入户方式', 'Acceso', 'Cách vào nhà'),
    timing: t('발생 시점', 'Start time', '発生時刻', '发生时间', 'Hora de inicio', 'Lúc bắt đầu'),
    spread: t('다른 공간 피해', 'Other rooms', '他の部屋への影響', '其他房间', 'Otras áreas', 'Phòng khác'),
    other: t('기타 정보', 'Other details', 'その他', '其他信息', 'Otros datos', 'Thông tin khác'),
  }
  const pct = (value: number, base: number) =>
    base
      ? new Intl.NumberFormat(tag(lang), { style: 'percent', maximumFractionDigits: 1 }).format(value / base)
      : '—'
  const names = new Intl.DisplayNames([tag(lang)], { type: 'language' })
  const total = data && Object.values(data.responses).reduce((s, n) => s + n, 0)
  const periods = [
    [1, t('오늘', 'Today', '今日', '今天', 'Hoy', 'Hôm nay')],
    [7, t('최근 7일', 'Last 7 days', '過去7日', '近7天', 'Últimos 7 días', '7 ngày qua')],
    [30, t('최근 30일', 'Last 30 days', '過去30日', '近30天', 'Últimos 30 días', '30 ngày qua')],
  ] as const

  return (
    <details
      className="panel workCard demoInsights"
      onToggle={(event) => {
        setData(undefined)
        setOpen(event.currentTarget.open)
      }}
    >
      <summary>
        <ChartNoAxesColumn size={18} aria-hidden />
        {t(
          '방문과 체험 반응',
          'Visits & demo feedback',
          '訪問とデモの反応',
          '访问和演示反馈',
          'Visitas y opiniones de la demo',
          'Lượt truy cập và phản hồi',
        )}
      </summary>
      <div className="insightTop">
        <div>
          {periods.map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={value === period}
              onClick={() => {
                if (period !== value) {
                  setPeriod(value)
                  setData(undefined)
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="link blue"
          disabled={data === undefined}
          onClick={() => {
            setData(undefined)
            refresh((value) => value + 1)
          }}
        >
          <RefreshCw size={15} aria-hidden />
          {words.refresh}
        </button>
      </div>
      {data === undefined ? (
        <p role="status" className="workActivity">
          {t('불러오는 중…', 'Loading…', '読み込み中…', '正在加载…', 'Cargando…', 'Đang tải…')}
        </p>
      ) : data === null ? (
        <p className="workError" role="alert">
          {words.error}
        </p>
      ) : (
        <>
          <small>
            {data.from} – {data.through} · PT
          </small>
          {!data.counts.visit ? (
            <p>
              {t(
                '이 기간에 집계된 세션이 없어요.',
                'No sessions recorded for this period.',
                'この期間の記録はありません。',
                '此期间暂无记录。',
                'No hay sesiones registradas en este período.',
                'Chưa ghi nhận phiên nào trong khoảng này.',
              )}
            </p>
          ) : (
            <>
              <div className="insightSummary">
                <div>
                  <span>
                    {t(
                      '시작 대비 완료율',
                      'Completion rate',
                      '開始からの完了率',
                      '体验完成率',
                      'Tasa de finalización',
                      'Tỷ lệ hoàn tất',
                    )}
                  </span>
                  <strong>{pct(data.counts.closed, data.counts.start)}</strong>
                  <small>
                    {stepLabels.closed} {data.counts.closed} / {stepLabels.start} {data.counts.start}
                  </small>
                </div>
                <div>
                  <span>{feedbackLabels.ready}</span>
                  <strong>{pct(data.responses.ready, total!)}</strong>
                  <small>
                    {t(
                      '응답 기준',
                      'Of all replies',
                      '回答全体',
                      '全部反馈',
                      'Del total de respuestas',
                      'Trong số phản hồi',
                    )}{' '}
                    · {data.responses.ready} / {total}
                  </small>
                </div>
              </div>
              <div className="insightColumns">
                <div>
                  <h3>
                    {t(
                      '단계별 도달 세션',
                      'Sessions reaching each step',
                      '段階別セッション数',
                      '各阶段会话数',
                      'Sesiones por etapa',
                      'Số phiên đến mỗi bước',
                    )}
                  </h3>
                  {steps.map((step) => (
                    <div key={step} className="insightLine">
                      <span>{stepLabels[step]}</span>
                      <b aria-hidden>
                        <i style={{ width: (100 * data.counts[step]) / data.counts.visit + '%' }} />
                      </b>
                      <strong>{data.counts[step]}</strong>
                    </div>
                  ))}
                </div>
                <div>
                  <h3>
                    {t(
                      '출동 전 필요한 정보',
                      'Dispatch feedback',
                      '手配前に必要な情報',
                      '派工反馈',
                      'Antes de enviar un equipo',
                      'Trước khi cử thợ',
                    )}{' '}
                    · {total}
                  </h3>
                  {choices.map((key) => (
                    <div key={key} className="insightLine">
                      <span>{feedbackLabels[key]}</span>
                      <strong>{data.responses[key]}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <small>
                {t(
                  '첫 화면 언어',
                  'Initial language',
                  '初期言語',
                  '初始语言',
                  'Idioma inicial',
                  'Ngôn ngữ ban đầu',
                )}{' '}
                ·{' '}
                {(Object.keys(data.languages) as Lang[])
                  .map((key) => names.of(key) + ' ' + data.languages[key])
                  .join(' · ')}
              </small>
            </>
          )}
          <small>
            {t(
              '첫 방문일 기준으로 탭마다 30분간 활동이 없으면 새 세션으로 셉니다. 재시도와 반복 응답은 한 번만 집계합니다. 방문자나 회사 수와는 다릅니다.',
              'Sessions are grouped by first visit and reset after 30 minutes of inactivity in a tab. One count per step and one reply per session. A session can’t identify a person or company.',
              '初回訪問日で集計。タブで30分操作がないと新しいセッションになります。各段階と回答は1回のみ。人数や会社数とは異なります。',
              '按首次访问日期统计。标签页闲置30分钟开启新会话。每阶段和反馈各计一次，不能代表人数或公司数。',
              'Se agrupan por primera visita. Tras 30 minutos de inactividad en una pestaña se inicia otra sesión. Una vez por etapa y una respuesta por sesión. No se cuentan personas ni empresas.',
              'Tính theo ngày truy cập đầu. Sau 30 phút không hoạt động trong thẻ sẽ bắt đầu phiên mới. Mỗi bước và phản hồi chỉ tính một lần mỗi phiên. Không phải số người hay công ty.',
            )}
          </small>
        </>
      )}
    </details>
  )
}
