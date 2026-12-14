import { useState } from 'react'
import { Clock3 } from 'lucide-react'
import { tag, useLocale } from './locale'
import { activityMetrics, timeDifference } from './serviceActivity'
import type { Ticket } from './workModel'
import { fieldMetrics } from './fieldReview'
import { labels } from './workText'

export function HandlingTime({
  ticket,
  save,
  busy,
}: {
  ticket: Ticket
  busy: boolean
  save: (a: string, p: unknown) => void
}) {
  const { t, lang } = useLocale()
  const [value, setValue] = useState(String(ticket.handlingMinutes ?? ''))
  return (
    <form
      className="wStack"
      onSubmit={(ev) => {
        ev.preventDefault()
        save('handling', value ? Number(value) : null)
      }}
    >
      <label>
        {t(
          '관리자 실제 업무 시간(분) · 선택',
          'Staff handling time in minutes · optional',
          '実作業時間（分）・任意',
          '管理人员用时（分钟）· 选填',
          'Minutos de gestión · opcional',
          'Số phút xử lý · tùy chọn',
        )}
        <input
          type="number"
          min={0.1}
          max={1440}
          step="0.1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <small>
        {t(
          '직접 응대한 시간만 적어주세요. 대기와 현장 작업은 제외합니다.',
          'Count only active staff time. Exclude waiting and on-site work.',
          '待機・現場作業を除いた対応時間です。',
          '仅记录实际处理时间，不包括等待和施工。',
          'Excluye esperas y trabajo en el inmueble.',
          'Không tính thời gian chờ và thi công.',
        )}
      </small>
      <button className="btn secondary" disabled={busy || String(ticket.handlingMinutes ?? '') === value}>
        {labels(lang).save}
      </button>
    </form>
  )
}

export function Operations({ tickets }: { tickets: Ticket[] }) {
  const { t, lang } = useLocale()
  const m = activityMetrics(tickets)
  const ai = fieldMetrics(tickets)
  const [baseline, setBaseline] = useState('')
  const result = timeDifference(m, Number(baseline))
  const num = (n: number) => n.toLocaleString(tag(lang), { maximumFractionDigits: 1 })
  const minutes = t('분', 'min', '分', '分钟', 'min', 'phút')
  return (
    <details className="panel workCard opsCard">
      <summary>
        <Clock3 size={19} />
        {t(
          '응답 시간과 업무 절감',
          'Response time & workload',
          '応答時間と効率',
          '响应与工时',
          'Respuesta y tiempo de gestión',
          'Phản hồi và thời gian xử lý',
        )}
      </summary>
      <small>
        {t(
          '통계에 동의한 실제 요청만 집계합니다. 첫 답장은 접수 후 관리 담당자가 작업실에 글을 남길 때까지입니다.',
          'Opted-in, live requests only. First response measures elapsed time from intake to the first management message.',
          '統計同意済みの実案件のみ。受付から管理者の初回返信までを計測。',
          '仅统计授权的真实请求。首次响应为收到请求至管理方首次回复的时间。',
          'Solo solicitudes reales con permiso. Primera respuesta desde la recepción hasta el primer mensaje del gestor.',
          'Chỉ yêu cầu thật đã đồng ý. Tính từ khi tiếp nhận đến tin nhắn đầu tiên của quản lý.',
        )}
      </small>
      <dl>
        {[
          [
            t(
              '첫 응답 중앙값',
              'Median first response',
              '初回返信の中央値',
              '首次响应中位数',
              'Mediana de primera respuesta',
              'Trung vị phản hồi đầu tiên',
            ),
            m.median === undefined ? '—' : num(m.median) + ' ' + minutes,
          ],
          [
            t(
              '관리자 답장 / 접수',
              'Replied / received',
              '返信済み / 受付',
              '已回复 / 收到',
              'Respondidas / recibidas',
              'Đã trả lời / đã nhận',
            ),
            m.replies + ' / ' + m.eligible,
          ],
          [
            t(
              '추가 질문 양식을 보낸 건',
              'Requests with a follow-up prompt',
              '追加質問の送信件数',
              '使用追问模板的请求',
              'Casos con pregunta adicional',
              'Yêu cầu hỏi thêm',
            ),
            m.clarified,
          ],
          [
            t(
              '긴급으로 상향 / 우선순위 검토',
              'Raised to urgent / priorities reviewed',
              '緊急に変更 / 確認数',
              '升级紧急 / 已复核',
              'Elevadas a urgente / revisadas',
              'Chuyển khẩn / đã xét',
            ),
            m.escalated + ' / ' + m.priorities,
          ],
          [
            t(
              'AI 최초 공종 일치',
              'First AI trade match',
              'AI初回業種一致',
              'AI 首次工种匹配',
              'Coincidencia inicial de oficio',
              'AI dự đoán đúng nghề',
            ),
            ai.n ? num((ai.matched * 100) / ai.n) + '% (' + ai.matched + '/' + ai.n + ')' : '—',
          ],
          [
            t(
              '비교 불가 / 현장 검토',
              'No valid comparison / reviewed',
              '比較対象外 / 検証済み',
              '无法比较 / 已复核',
              'Sin comparación / revisadas',
              'Không so được / đã duyệt',
            ),
            ai.reviewed - ai.n + ' / ' + ai.reviewed,
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>
        {t(
          '업무 시간 비교',
          'Compare staff time',
          '作業時間の比較',
          '工时对比',
          'Comparar tiempo',
          'So sánh thời gian',
        )}
      </h3>
      <small>
        {t(
          '검토한 완료 건 중 담당자가 실제 업무 시간을 남긴 건만 비교합니다. 기존 처리 시간은 직접 입력한 가정값입니다.',
          'Only reviewed completions with staff-entered minutes count. The prior average you enter is an estimate.',
          '対応時間を記録した検証済み完了案件のみ。比較元は入力した推定値です。',
          '仅比较已复核且记录了工时的已完成工单。原平均时间为输入的估计值。',
          'Solo cierres revisados con tiempo registrado. El promedio anterior es una estimación.',
          'Chỉ tính hồ sơ đã xác nhận và ghi thời gian. Mức trước đây là ước tính.',
        )}
      </small>
      <div className="opsCompare">
        <label>
          {t(
            '도입 전 건당 평균(분)',
            'Prior min per request',
            '従来の平均（分）',
            '原每单分钟',
            'Promedio anterior (min)',
            'Trước đây (phút)',
          )}
          <input
            type="number"
            min="0.1"
            max="1440"
            step="0.1"
            inputMode="decimal"
            value={baseline}
            onChange={(ev) => setBaseline(ev.target.value)}
          />
        </label>
        <div>
          <span>
            {t(
              '기록 평균',
              'Logged average',
              '記録平均',
              '记录平均',
              'Promedio registrado',
              'Trung bình ghi nhận',
            )}{' '}
            · n={m.timed}
          </span>
          <strong>{m.timed ? num(m.total / m.timed) + ' ' + minutes : '—'}</strong>
        </div>
      </div>
      <div role="status" className="wBanner">
        {!m.timed ? (
          t(
            '완료 건에서 업무 시간을 기록하고 관리자 검토를 마치면 비교할 수 있어요.',
            'Record staff minutes on a completed request, then review it to see a comparison.',
            '完了案件に時間を入力し、確認してください。',
            '请在已完成工单中记录工时并完成复核。',
            'Registra el tiempo de un cierre y revísalo para comparar.',
            'Ghi thời gian cho hồ sơ hoàn tất và duyệt để so sánh.',
          )
        ) : result === undefined ? (
          t(
            '기존 평균을 0~1,440분 범위에서 입력해 주세요.',
            'Enter a prior average above 0, up to 1,440 minutes.',
            '従来の平均時間を入力してください。',
            '输入原平均工时。',
            'Introduce el promedio anterior.',
            'Nhập mức trung bình trước đây.',
          )
        ) : (
          <>
            {result < 0
              ? t(
                  '추정 추가 시간',
                  'Estimated extra time',
                  '推定増加時間',
                  '预计增加',
                  'Tiempo extra estimado',
                  'Thời gian tăng ước tính',
                )
              : t(
                  '추정 절감 시간',
                  'Estimated time saved',
                  '推定削減時間',
                  '预计节省',
                  'Ahorro estimado',
                  'Tiết kiệm ước tính',
                )}{' '}
            ·{' '}
            <b>
              {num(Math.abs(result))} {minutes}
            </b>
          </>
        )}
      </div>
    </details>
  )
}
