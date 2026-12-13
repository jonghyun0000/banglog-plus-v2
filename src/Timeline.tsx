import { roomName } from './roomNames'
import { useEffect, useState } from 'react'
import { CalendarCheck, ChevronRight, House as HouseIcon, QrCode, Wrench } from 'lucide-react'
import { daysLeft, genuine, houseFile, localDay, milestones, type Asset, type House } from './House'
import { connectedHome } from './connection'
import { entryLink, roomAddress, storeEntry } from './LinkLedger'
import { type Entry, entry } from './state'
import { guideFor } from './guideLocale'
import { amount, tag, useLocale } from './locale'
import { commonRooms, followCalendar, timeline } from './journey'
import { followDay, isDue } from './fieldReview'
import { standalone } from './standalone'

export function AreaButtons({
  value,
  change,
  recent = [],
}: {
  value?: string
  change: (room: string) => void
  recent?: string[]
}) {
  const { lang, t } = useLocale()
  const areas = [
    ...new Set([
      ...recent
        .map((r) => roomName(r, lang))
        .filter(Boolean)
        .slice(0, 3),
      ...commonRooms(lang),
    ]),
  ]
  return (
    <div
      className="areaButtons"
      role="group"
      aria-label={t(
        '공간 선택',
        'Choose a room',
        '場所を選ぶ',
        '选择房间',
        'Elegir habitación',
        'Chọn phòng',
      )}
    >
      {areas.map((area) => (
        <button
          key={area}
          type="button"
          aria-pressed={area === roomName(value, lang)}
          onClick={() => change(area === roomName(value, lang) ? '' : area)}
        >
          {area}
        </button>
      ))}
    </div>
  )
}

export function HomeStatus({
  history,
  house,
  onOpen,
}: {
  history: Entry[]
  house: () => void
  onOpen: (e: Entry) => void
}) {
  const { t } = useLocale()
  const [h, setHouse] = useState<House>()
  useEffect(() => {
    let live = true
    houseFile()
      .then((data) => {
        if (live) setHouse(data)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  const items = history.filter(genuine)
  const due = items.find((e) => isDue(e))
  const profile = connectedHome()
  const upcoming = milestones(h?.assets ?? []).filter(
    (m) => daysLeft(m.day) <= 30 && (m.type === 'check' || daysLeft(m.day) >= 0),
  )
  return (
    <div className="homePulse">
      <button type="button" onClick={house} className="pulseLink">
        {profile || h?.info.nickname || standalone ? <HouseIcon /> : <QrCode />}
        <span>
          <strong>
            {h?.info.nickname ||
              profile?.building ||
              t(
                '우리 집 등록하기',
                'Set up my home',
                '住まいを登録',
                '登记我的家',
                'Registrar mi hogar',
                'Đăng ký nhà',
              )}
          </strong>
          <small>
            {upcoming.length
              ? t(
                  '점검·보증 일정',
                  'Service & warranties',
                  '点検・保証',
                  '检查与保修',
                  'Revisiones y garantías',
                  'Lịch và bảo hành',
                ) +
                ' · ' +
                upcoming.length
              : profile || items.length || h?.assets.length || standalone
                ? t(
                    '수리 이력과 보증서',
                    'Repairs and warranties',
                    '修理履歴・保証書',
                    '维修与保修',
                    'Reparaciones y garantías',
                    'Lịch sử và bảo hành',
                  )
                : t(
                    '관리실 QR로 연결하거나 직접 등록해요',
                    'Use a property QR or add your home',
                    '管理用QRまたは手動で登録',
                    '扫码连接物业或自行登记',
                    'Con QR de la administración o manualmente',
                    'Quét QR ban quản lý hoặc tự đăng ký',
                  )}
          </small>
        </span>
        <ChevronRight />
      </button>
      {due && <LocalCheck e={due} onOpen={onOpen} />}
    </div>
  )
}

export function CheckDate({ at, id }: { at: number; id: string }) {
  const { t, lang } = useLocale()
  const title = t(
    '수리 30일 후 재발 확인',
    '30-day repair check',
    '修理30日後の確認',
    '维修30天回访',
    'Revisión a los 30 días',
    'Kiểm tra sau 30 ngày',
  )
  const when = new Date(followDay(at))
  return (
    <div className="checkDate">
      <span>
        <CalendarCheck size={18} />
        {title} · {when.toLocaleDateString(tag(lang))}
      </span>
      <a
        download="banglog-check.ics"
        href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(followCalendar(at, id, title))}
      >
        {t(
          '달력에 추가',
          'Add to calendar',
          'カレンダーに追加',
          '加入日历',
          'Añadir al calendario',
          'Thêm vào lịch',
        )}
      </a>
    </div>
  )
}
export function CheckQuestion({
  answer,
  disabled = false,
}: {
  answer: (value: boolean) => void
  disabled?: boolean
}) {
  const { t } = useLocale()
  return (
    <div className="checkQuestion">
      <strong>
        {t(
          '수리 후 같은 문제가 다시 생겼나요?',
          'Did the same problem return?',
          '修理後に再発しましたか？',
          '修好后又出现相同问题了吗？',
          '¿Volvió el mismo problema?',
          'Sự cố có tái diễn sau khi sửa không?',
        )}
      </strong>
      <div>
        <button type="button" disabled={disabled} onClick={() => answer(false)}>
          {t('아니요, 괜찮아요', 'No, all good', '問題なし', '没有', 'No, todo bien', 'Không, vẫn ổn')}
        </button>
        <button type="button" disabled={disabled} onClick={() => answer(true)}>
          {t(
            '네, 다시 생겼어요',
            'Yes, it returned',
            '再発した',
            '再次出现',
            'Sí, volvió',
            'Có, đã tái diễn',
          )}
        </button>
      </div>
    </div>
  )
}
export function LocalCheck({ e, onOpen }: { e: Entry; onOpen: (e: Entry) => void }) {
  const { t, lang, recordError } = useLocale()
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)
  const [offline, setOffline] = useState(false)
  if (!e.completedAt || !e.done || !genuine(e)) return null
  const linked = entryLink(e)
  if (e.followUp)
    return e.followUp.recurred ? (
      <button
        type="button"
        className="timelineLink"
        onClick={() => onOpen({ ...entry(e.kind, 'manual'), room: e.room, previousId: e.id })}
      >
        {t(
          '같은 공간 다시 점검',
          'Start a fresh check',
          '同じ場所を再確認',
          '重新检查',
          'Revisar de nuevo',
          'Kiểm tra lại',
        )}
        <ChevronRight size={17} />
      </button>
    ) : null
  if (!isDue(e)) return <CheckDate at={e.completedAt} id={e.id} />
  return (
    <div className="localCheck">
      <small>
        {[roomName(e.room, lang), guideFor(e.kind, lang).name, localDay(new Date(e.completedAt))]
          .filter(Boolean)
          .join(' · ')}
      </small>
      {linked && !offline ? (
        <>
          <a href={roomAddress(linked.access)} className="timelineLink">
            {t(
              '30일 재발 확인하기',
              'Complete the 30-day check',
              '30日後の確認',
              '30天回访',
              'Revisión de los 30 días',
              'Kiểm tra sau 30 ngày',
            )}
            <ChevronRight size={17} />
          </a>
          <button type="button" className="link" onClick={() => setOffline(true)}>
            {t(
              '링크가 만료됐다면 기기에만 기록',
              'Link expired? Record on device',
              '期限切れの場合は端末に記録',
              '链接已失效？在本机记录',
              '¿Caducó el enlace? Guardar aquí',
              'Liên kết hết hạn? Lưu trên máy',
            )}
          </button>
        </>
      ) : (
        <CheckQuestion
          disabled={pending}
          answer={(recurred) => {
            setPending(true)
            storeEntry({ ...e, followUp: { at: Date.now(), recurred } })
              .catch(() => setError(true))
              .finally(() => setPending(false))
          }}
        />
      )}
      {error && <p role="alert">{recordError}</p>}
    </div>
  )
}
type Props = { history: Entry[]; assets: Asset[]; onOpen: (e: Entry) => void; onAsset: (a: Asset) => void }
export function Timeline({ history, assets, onOpen, onAsset }: Props) {
  const { lang, t, doneLabel } = useLocale()
  const [filter, set] = useState('')
  const all = t('전체 공간', 'All rooms', 'すべての場所', '所有房间', 'Todos los espacios', 'Mọi phòng')
  const areas = [
    ...new Set([...history, ...assets].map((e) => roomName(e.room, lang)).filter((v): v is string => !!v)),
  ]
  const room = areas.includes(filter) ? filter : ''
  const list = timeline(history, assets, room)
  const words = {
    open: t('문제 기록', 'Reported', '記録', '记录问题', 'Incidencia', 'Ghi nhận'),
    complete: doneLabel,
    visit: t('업체 방문', 'Visit', '訪問', '上门', 'Visita', 'Thợ đến'),
    asset: t('구입', 'Purchased', '購入', '购入', 'Compra', 'Đã mua'),
    again: t('재발', 'Recurred', '再発', '复发', 'Reincidencia', 'Tái diễn'),
    fine: t(
      '30일 확인 완료',
      '30-day check complete',
      '30日確認済み',
      '30天回访完成',
      '30 días sin incidencias',
      'Đã kiểm tra 30 ngày',
    ),
  }
  return (
    <section className="timeline">
      <div className="timelineHead">
        <h3>
          {t(
            '공간별 이력',
            'History by room',
            '場所別の履歴',
            '房间历史',
            'Historial por zona',
            'Lịch sử theo phòng',
          )}
        </h3>
        {areas.length > 0 && (
          <select aria-label={all} value={room} onChange={(ev) => set(ev.target.value)}>
            <option value="">{all}</option>
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        )}
      </div>
      {!list.length && (
        <p>
          {t(
            '수리 기록을 저장하면 날짜순으로 보여요.',
            'Save a repair to start your timeline.',
            '修理を保存すると表示されます。',
            '保存维修记录后按时间显示。',
            'Guarda reparaciones para verlas aquí.',
            'Lưu sửa chữa để xem theo ngày.',
          )}
        </p>
      )}
      {list.map(({ e, at, item, type, visit }, idx) => {
        const linked = e && entryLink(e)
        const cost =
          e?.currency &&
          (visit
            ? visit.amount
            : type === 'complete' || (type === 'open' && e.done && !e.completedAt)
              ? e.actualCost
              : undefined)
        const title = [roomName(e?.room || item?.room, lang), e ? guideFor(e.kind, lang).name : item?.name]
          .filter(Boolean)
          .join(' · ')
        return (
          <article key={[e?.id || item?.id, type, at, idx].join('-')} className="timelineRow">
            <button
              type="button"
              className="timeSummary"
              onClick={() => (e ? onOpen(e) : item && onAsset(item))}
            >
              <span>
                <small>
                  {new Date(at).toLocaleDateString(tag(lang))} · {words[type]}{' '}
                  {visit && visit.approved === undefined
                    ? t(
                        ' · 확인 대기',
                        ' · Pending',
                        ' · 確認待ち',
                        ' · 待确认',
                        ' · Pendiente',
                        ' · Chờ xác nhận',
                      )
                    : visit && !visit.approved
                      ? t(' · 재점검', ' · Recheck', ' · 再確認', ' · 复查', ' · Revisar', ' · Kiểm tra lại')
                      : ''}
                </small>
                <b>{title}</b>
                <span>
                  {[
                    visit?.provider,
                    visit?.fix,
                    type === 'complete' && e?.actualCode,
                    item?.code,
                    typeof cost === 'number' && e?.currency && amount(cost, e.currency, lang),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <ChevronRight size={18} />
            </button>
            {e && type === 'open' && linked && (
              <a className="timelineLink" href={roomAddress(linked.access)}>
                <Wrench size={16} />
                {t(
                  '접수 진행 상황',
                  'View repair status',
                  '受付状況',
                  '维修进度',
                  'Ver seguimiento',
                  'Tiến độ sửa chữa',
                )}
              </a>
            )}
            {e && type === 'complete' && <LocalCheck e={e} onOpen={onOpen} />}
          </article>
        )
      })}
    </section>
  )
}
