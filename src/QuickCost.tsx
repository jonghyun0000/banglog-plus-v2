import { Locate } from './Locate'
import { UsPrice } from './UsPrice'
import { useState } from 'react'
import { Modal } from './Home'
import { Material } from './LocalCosts'
import { ArrowUpRight, Check, ChevronRight } from 'lucide-react'
import { getTrade } from './guide'
import { useLocale } from './locale'
import { koreanMarket, money } from './market'
import { finishLabel } from './marketMaterials'
import { copyFor } from './marketText'
import { estimateRepairs, matchWallpapers, wallpapers } from './pricing'
import { printable } from './RepairSheet'
import { costsFor } from './serviceCostLocale'
import { selectScope, type Entry } from './state'

type Props = {
  e: Entry
  change: (patch: Partial<Entry>) => void
  history?: Entry[]
  chooseKorea?: () => void
  openCosts: () => void
  openRequest: () => void
}

export function QuickCost({ e, change, history, chooseKorea, openCosts, openRequest }: Props) {
  const { t, country, countryLabel, lang, openSettings } = useLocale()
  if (!printable(e) || ![0, 1, 2].includes(e.answer)) return null
  const tr = copyFor(lang)
  if (!country)
    return (
      <div className="quickCost quickCountry">
        <Locate />
        {chooseKorea && (
          <button type="button" onClick={chooseKorea}>
            {t('대한민국', 'South Korea', '韓国', '韩国', 'Corea del Sur', 'Hàn Quốc')}
          </button>
        )}
        <button type="button" onClick={openSettings}>
          {t('다른 국가 선택', 'Other countries', '他の国を選ぶ', '其他国家', 'Otro país', 'Quốc gia khác')}
          <ChevronRight size={17} aria-hidden />
        </button>
      </div>
    )

  const trade = getTrade(e.kind, e.answer)
  const dryPaper =
    trade === 'wallpaper' && e.answer === 0 && (!e.diagnosis || e.diagnosis.condition === 'clear')
  if (koreanMarket(country) && dryPaper)
    return <WallpaperBudget history={history} e={e} change={change} openCosts={openCosts} />

  // Start with one scoped, attributed example. A wet finish needs leak detection first.
  const [offer] = costsFor(trade, trade === e.kind ? e.answer : 1, country, lang)
  return (
    <div className="quickCost">
      {offer ? (
        <>
          {country === 'US' ? (
            <UsPrice kind={trade} answer={trade === e.kind ? e.answer : 1} />
          ) : (
            <>
              <div className="quickPair">
                <span>{offer.label}</span>
                <b>{offer.price}</b>
              </div>
              <p>{offer.note}</p>
              <a className="quickSource" href={offer.url} target="_blank" rel="noreferrer">
                {t(
                  '공개 사례',
                  'Published example',
                  '公開事例',
                  '公开案例',
                  'Ejemplo publicado',
                  'Ví dụ công khai',
                )}{' '}
                · {offer.source} <ArrowUpRight size={16} aria-hidden />
              </a>
            </>
          )}
          <button type="button" className="quickDetail" onClick={openCosts}>
            {t(
              '다른 비용 사례 보기',
              'See cost details',
              '費用の詳細',
              '费用详情',
              'Ver detalles de costes',
              'Chi tiết giá',
            )}
            <ChevronRight size={18} aria-hidden />
          </button>
        </>
      ) : (
        <>
          <p>
            {countryLabel} ·{' '}
            {t(
              '이 작업은 현지 견적이 필요해요.',
              'This job needs a local quote.',
              'この作業には現地見積もりが必要です。',
              '此项服务需当地报价。',
              'Este trabajo requiere un presupuesto local.',
              'Việc này cần báo giá tại địa phương.',
            )}
          </p>
          <button className="quickDetail" type="button" onClick={openRequest}>
            {t(
              '보낼 문자 준비',
              'Prepare a message',
              '見積依頼文を見る',
              '查看询价短信',
              'Ver solicitud de presupuesto',
              'Xem tin nhắn hỏi giá',
            )}
            <ChevronRight size={18} aria-hidden />
          </button>
          {dryPaper && (
            <button className="quickDetail" type="button" onClick={openCosts}>
              {tr('simulate')} <ChevronRight size={18} aria-hidden />
            </button>
          )}
        </>
      )}
    </div>
  )
}

function WallpaperBudget({
  e,
  change,
  history,
  openCosts,
}: Pick<Props, 'e' | 'change' | 'openCosts' | 'history'>) {
  const [materials, setMaterials] = useState(false)
  const { lang, t } = useLocale()
  const tr = copyFor(lang)
  const picked = wallpapers.find((w) => w.id === e.selected)
  const paper =
    picked ??
    matchWallpapers(
      e.tone ?? e.diagnosis?.tone ?? '아이보리',
      e.texture ?? e.diagnosis?.texture ?? '직물',
      e.hex,
    )[0]
  const all = estimateRepairs({ ...e.size, wallpaper: paper })
  const selected = all.find((m) => m.id === e.scope) ?? all[0]
  const { damageCm, width, depth, height } = e.size
  const dimensions =
    selected.id === 'patch'
      ? damageCm.toLocaleString(lang) + ' cm'
      : [width, ...(selected.id === 'room' ? [depth] : []), height]
          .map((v) => v.toLocaleString(lang))
          .join(' × ') + ' m'
  const material = finishLabel(paper.material, lang) + ' ' + paper.code
  const patch = selected.id === 'patch'
  const materialTitle = t(
    '비슷한 벽지 보기',
    'Similar wallpaper',
    '似た壁紙を見る',
    '相似墙纸',
    'Papeles similares',
    'Giấy dán tương tự',
  )
  return (
    <>
      <div className="quickCost">
        <p>
          {tr(e.measured ? 'verified' : 'unverified')} · {tr(selected.id)} {dimensions}
          {e.measured && e.measuredScope && (
            <span className="quickMaterial">
              {t(
                '다른 범위의 금액은 예시예요.',
                'Other scopes use sample measurements.',
                '他の範囲は一例です。',
                '其他范围为示例价格。',
                'Los demás importes usan medidas de ejemplo.',
                'Các phạm vi khác dùng số đo mẫu.',
              )}
            </span>
          )}
        </p>
        <div className="quickRows" role="group" aria-label={tr('compare')}>
          {all.map((m) => (
            <button
              type="button"
              key={m.id}
              className="quickPair"
              aria-pressed={m.id === selected.id}
              onClick={() => change(selectScope(e, m.id))}
            >
              <span>
                <i aria-hidden>{m.id === selected.id && <Check size={14} strokeWidth={3} />}</i>
                {tr(m.id)}
              </span>
              <b>{m.quoteOnly ? tr('onsite') : money(lang, m.low) + ' – ' + money(lang, m.high)}</b>
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {selected.quoteOnly ? tr(patch ? 'maxPatch' : 'limit') : tr(patch ? 'patchCost' : 'install')}
        </p>
        <div className="quickEdits">
          <button type="button" className="quickDetail" onClick={openCosts}>
            {t('치수 입력', 'Measurements', '寸法を入力', '输入尺寸', 'Medidas', 'Nhập số đo')}
            <ChevronRight size={16} aria-hidden />
          </button>
          <button
            type="button"
            className="quickMaterialBtn"
            aria-haspopup="dialog"
            onClick={() => setMaterials(true)}
          >
            <span aria-hidden style={{ backgroundColor: paper.hex }} />
            {materialTitle}
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
        <p className="quickMaterial">
          {picked
            ? t('선택한 벽지', 'Selected', '選択中', '已选择', 'Elegido', 'Đã chọn')
            : t('예시 벽지', 'Example', '例', '示例', 'Ejemplo', 'Ví dụ')}{' '}
          · {material}
        </p>
      </div>
      {materials && (
        <Modal title={materialTitle} close={() => setMaterials(false)}>
          <Material editFirst e={e} change={change} paper={paper} history={history ?? []} />
          <div className="paperConfirm">
            <button className="btn photoDone" type="button" onClick={() => setMaterials(false)}>
              {t('수리비 보기', 'View costs', '費用を見る', '查看费用', 'Ver costes', 'Xem chi phí')}
              {' · '}
              {paper.code}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
