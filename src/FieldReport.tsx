import { useEffect, useState } from 'react'
import { api } from './Work'
import { useLocale, amount } from './locale'
import { type Ticket, type Room, ticketTotal, firstVisit } from './workModel'
import { fieldMetrics, matchedProof, isDue } from './fieldReview'
import { CheckDate, CheckQuestion } from './Timeline'
import { ProofPanel, type Proof } from './Proof'
import { records } from './state'
import { linkedTicket } from './LinkLedger'
import { guideFor } from './guideLocale'

export function FieldReport({ room, onUpdated }: { room: Room; onUpdated: (r: Room) => void }) {
  const { ticket: w, access } = room
  const { t, lang } = useLocale()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [saved, setSaved] = useState(false)
  const total = ticketTotal(w)
  const [proof, set] = useState<Proof>({ actualCost: w.evidence?.paid ?? total })
  useEffect(() => {
    let live = true
    const local = linkedTicket(w.id, true)
    if (access.role === 'owner' && local && access.key === local.access.key) {
      records('list')
        .then((items) => {
          const e = items.find((i) => i.id === local.entryId)
          if (live && e)
            set((p) => ({
              ...p,
              image: p.image ?? e.image,
              afterPhoto: p.afterPhoto ?? e.afterPhoto,
              receipt: p.receipt ?? e.receipt,
            }))
        })
        .catch(() => {})
    }
    return () => {
      live = false
    }
  }, [w.id, access.key, access.role])
  if (w.trial || w.status !== 'closed' || !w.confirmed) return null
  const evidence = w.evidence
  const owner = access.role === 'owner'
  async function submit(action: string, payload: object) {
    if (busy) return
    setBusy(true)
    setError(false)
    setSaved(false)
    try {
      const result = await api<Room>(action, access, payload, w.rev)
      onUpdated(result)
      setSaved(true)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const paid = t('실제 결제액', 'Paid', '支払額', '实付', 'Pago', 'Đã trả')
  const ok = matchedProof(total, w.currency, evidence)
  return (
    <div className="fieldReport">
      {evidence && (
        <div className="receiptCompare" data-ok={ok}>
          <b>
            {paid} · {amount(evidence.paid, w.currency, lang)}
          </b>
          <span>
            {ok
              ? t(
                  '입주자가 전후를 확인했고 영수증과 업체 합계가 일치해요.',
                  'Resident compared both photos. Receipt and repair total agree.',
                  '居住者が前後を確認し、領収書と業者合計が一致。',
                  '住户已核对前后照片，收据与维修合计相符。',
                  'El residente comparó fotos. El recibo coincide con el total.',
                  'Đã so sánh ảnh. Biên lai khớp tổng tiền.',
                )
              : evidence.paid !== total ||
                  (evidence.receipt !== undefined && evidence.paid !== evidence.receipt)
                ? t(
                    '금액이 달라요. 업체 합계와 영수증을 확인하세요.',
                    'Amounts differ. Check the total and receipt.',
                    '金額が異なります。合計と領収書を確認。',
                    '金额不同，请核对。',
                    'Revisa las diferencias de importe.',
                    'Số tiền khác nhau, hãy kiểm tra.',
                  )
                : t(
                    '사진 또는 영수증 대조가 남았어요.',
                    'Photo or receipt check pending.',
                    '写真または領収書の確認待ち。',
                    '待核对照片或收据。',
                    'Falta cotejar fotos o recibo.',
                    'Chưa đối chiếu ảnh hoặc biên lai.',
                  )}
          </span>
        </div>
      )}
      {owner && (
        <details className="evidenceBox">
          <summary>
            {t(
              '수리 전후와 결제액 확인',
              'Check photos and payment',
              '修理前後と支払額を確認',
              '核对照片与费用',
              'Comprobar fotos y pago',
              'Kiểm tra ảnh và tiền',
            )}
          </summary>
          <ProofPanel
            value={proof}
            currency={w.currency}
            update={(patch) => {
              set((p) => ({ ...p, ...patch }))
              setSaved(false)
            }}
            lock
          />
          <label>
            {paid} · {w.currency}
            <input
              type="number"
              min="0"
              max="99999999999"
              step="any"
              value={proof.actualCost ?? ''}
              onChange={(ev) => {
                set({ ...proof, actualCost: ev.target.value === '' ? undefined : ev.target.valueAsNumber })
                setSaved(false)
              }}
            />
          </label>
          <small>
            {t(
              '공유할 항목은 결제액, 영수증 금액과 사진 확인 여부입니다. 사진과 문서 원본은 공유하지 않아요.',
              'Share paid and receipt amounts and photo check status only. No images or documents.',
              '支払額、領収書の金額、写真確認の有無のみ共有します。',
              '只分享实付、收据金额与照片核对状态。',
              'Solo se comparten los importes y la revisión de fotos.',
              'Chỉ chia sẻ số tiền và tình trạng đối chiếu ảnh.',
            )}
          </small>
          <button
            type="button"
            className="btn"
            disabled={
              busy ||
              proof.actualCost === undefined ||
              proof.actualCost < 0 ||
              !!(proof.receipt && proof.receipt.currency !== w.currency)
            }
            onClick={() =>
              void submit('evidence', {
                paid: proof.actualCost,
                receipt: proof.receipt?.amount,
                currency: w.currency,
                pair: !!proof.paired,
              })
            }
          >
            {t(
              '대조 결과 공유',
              'Share review',
              '確認結果を共有',
              '分享核对结果',
              'Compartir revisión',
              'Chia sẻ đối chiếu',
            )}
          </button>
        </details>
      )}
      {w.followUp ? (
        <b>
          {w.followUp.recurred
            ? t(
                '30일 확인 · 재발',
                '30-day check · returned',
                '30日確認 · 再発',
                '30天回访 · 复发',
                '30 días · reincidencia',
                '30 ngày · tái diễn',
              )
            : t(
                '30일 확인 · 이상 없음',
                '30-day check · no recurrence',
                '30日確認 · 問題なし',
                '30天回访 · 无复发',
                '30 días · sin reincidencia',
                '30 ngày · không tái diễn',
              )}
        </b>
      ) : (
        owner &&
        w.completedAt &&
        (isDue(w) ? (
          <CheckQuestion disabled={busy} answer={(recurred) => void submit('followUp', { recurred })} />
        ) : (
          <CheckDate at={w.completedAt} id={w.id} />
        ))
      )}
      {saved && (
        <p role="status">
          {t('결과를 기록했어요.', 'Recorded.', '記録しました。', '已记录。', 'Guardado.', 'Đã lưu.')}
        </p>
      )}
      {error && (
        <p role="alert">
          {t(
            '저장하지 못했어요. 새로고침 후 다시 시도하세요.',
            'Could not save. Refresh and try again.',
            '更新後もう一度お試しください。',
            '请刷新后重试。',
            'Actualiza y vuelve a intentarlo.',
            'Hãy tải lại rồi thử lại.',
          )}
        </p>
      )}
    </div>
  )
}

export function FieldMetrics({ tickets }: { tickets: Ticket[] }) {
  const { t, lang } = useLocale()
  const m = fieldMetrics(tickets)
  const count = (a: number, b: number) => (b ? a + ' / ' + b : '—')
  return (
    <details className="panel fieldMetrics">
      <summary>
        {t(
          'AI 판단과 현장 결과',
          'AI and field results',
          'AIと現場の結果',
          'AI与现场结果',
          'IA y resultados reales',
          'AI và kết quả thực tế',
        )}{' '}
        · {m.n}
      </summary>
      <p>
        {t(
          '통계에 동의하고 입주자와 관리자가 확인한 실제 완료 건만 포함합니다. AI의 최초 분류와 첫 승인 공종을 비교합니다. 원인이나 안전 판단의 정확도를 뜻하지 않아요.',
          'Only opted-in, closed and reviewed cases. Original AI category vs first accepted trade. This does not assess cause or safety.',
          '同意・完了・確認済みの案件でAIの分類と最初の承認工種を比較。原因や安全性の精度ではありません。',
          '仅统计已同意、完成和复核的案件，比较AI分类与首个确认工种，不代表原因或安全准确率。',
          'Casos con permiso, cerrados y revisados. Categoría inicial y primer oficio aceptado. No evalúa causa ni seguridad.',
          'Chỉ dùng hồ sơ đã đồng ý và xác nhận. So sánh loại AI và nghề được duyệt đầu tiên, không đo nguyên nhân hay an toàn.',
        )}
      </p>
      <dl>
        {[
          [t('검토 완료', 'Reviewed', '確認済み', '已核对', 'Revisados', 'Đã duyệt'), m.reviewed],
          [
            t(
              'AI 분류 일치',
              'AI category matches',
              'AI分類一致',
              'AI分类相符',
              'Coincidencia IA',
              'AI khớp',
            ),
            count(m.matched, m.n),
          ],
          ...m.models.map((r) => [r.model, count(r.correct, r.n)]),
          [
            t(
              '전후 확인 및 영수증 일치',
              'Photos checked and receipt matched',
              '写真確認・領収書一致',
              '照片已核对且金额相符',
              'Fotos y recibo cotejados',
              'Ảnh và biên lai khớp',
            ),
            count(m.verified, m.reviewed),
          ],
          [
            t(
              '30일 응답 / 대상',
              '30-day replies / due',
              '30日回答 / 対象',
              '30天回复 / 应回访',
              'Respuestas / previstos',
              'Phản hồi / đến hạn',
            ),
            count(m.answers, m.eligible),
          ],
          [
            t(
              '재발 / 응답',
              'Recurrences / replies',
              '再発 / 回答',
              '复发 / 回复',
              'Reincidencias / respuestas',
              'Tái diễn / phản hồi',
            ),
            count(m.recurred, m.answers),
          ],
        ].map(([label, value], i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {m.mismatches.length > 0 && (
        <details>
          <summary>
            {t(
              '분류가 달랐던 사례',
              'Classification differences',
              '異なる分類',
              '分类差异',
              'Diferencias',
              'Trường hợp khác biệt',
            )}{' '}
            · {m.mismatches.length}
          </summary>
          {m.mismatches.map((w) => (
            <p key={w.id}>
              {w.model} · {new Date(w.created).toLocaleDateString(lang)} · {guideFor(w.predicted!, lang).name}{' '}
              → {guideFor(firstVisit(w)!.trade, lang).name}
            </p>
          ))}
        </details>
      )}
    </details>
  )
}
