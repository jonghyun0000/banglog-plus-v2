import { displayLength, metricLength, areaString, lengthUnit } from './units'
import { useState } from 'react'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { matchWallpapers, estimateRepairs, wallpapers, type Wallpaper } from './pricing'
import { selectScope, type Entry } from './state'
import { amount, useLocale } from './locale'
import { currencyFor } from './countries'
import { Schematic } from './Schematic'
import { copyFor } from './marketText'
import { koreanMarket, koreanRoll, money, needed, simulateCost } from './market'
import { finishLabel, localizedProduct, sampleColor, textureKeys, toneKeys } from './marketMaterials'

type Edit = { e: Entry; change: (data: Partial<Entry>) => void }
type WithPaper = Edit & { paper: Wallpaper; editFirst?: boolean }
export function Material({ e, change, paper, history, editFirst }: WithPaper & { history: Entry[] }) {
  const [all, setAll] = useState(false)
  const { lang, country, exampleLabel } = useLocale()
  const tr = copyFor(lang),
    kr = koreanMarket(country)
  const tone = e.tone ?? e.diagnosis?.tone ?? '아이보리'
  const texture = e.texture ?? e.diagnosis?.texture ?? '직물'
  const list = kr ? matchWallpapers(tone, texture, e.hex) : []
  const codes = kr
    ? [
        ...new Set(
          history
            .filter(
              (x) =>
                x.done &&
                x.kind === 'wallpaper' &&
                x.actualCode &&
                x.source !== 'example' &&
                !x.run?.sample &&
                (!x.currency || x.currency === 'KRW'),
            )
            .map((x) => x.actualCode!),
        ),
      ]
    : []
  const hasMatch =
    e.hex || ((e.tone || e.diagnosis?.tone) && !['판단 어려움', '기타', '브라운'].includes(tone))
  const controls = (
    <div className="finishControls">
      <label>
        {tr('color')}
        <select
          aria-label={tr('color')}
          value={tone}
          onChange={(ev) => change({ tone: ev.target.value, hex: undefined, selected: undefined })}
        >
          {[...new Set([tone, ...toneKeys])].map((t) => (
            <option key={t} value={t}>
              {finishLabel(t, lang)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tr('texture')}
        <select
          aria-label={tr('texture')}
          value={texture}
          onChange={(ev) => change({ texture: ev.target.value, selected: undefined })}
        >
          {[...new Set([texture, ...textureKeys])].map((t) => (
            <option key={t} value={t}>
              {finishLabel(t, lang)}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
  if (!kr)
    return (
      <details className="panel costEase paperChoices" open={editFirst}>
        <summary>
          {tr('localMaterial')}
          <span className="currentFinish">
            <span className="swatch" style={{ backgroundColor: sampleColor(tone, e.hex) }} />
            {!hasMatch && exampleLabel + ' · '}
            {finishLabel(tone, lang)} · {finishLabel(texture, lang)}
          </span>
        </summary>
        <p>{tr('store')}</p>
        {controls}
        {!hasMatch && <small>{tr('sample')}</small>}
      </details>
    )
  const roll = koreanRoll(paper)
  const Wrapper = editFirst ? 'section' : 'details'
  return (
    <Wrapper className="panel costEase paperChoices">
      {!editFirst && (
        <summary>
          {tr('materials')}
          <span className="currentFinish">
            <span className="swatch" style={{ backgroundColor: paper.hex }} />
            {exampleLabel} · {localizedProduct(paper, lang).name} · {paper.code}
          </span>
        </summary>
      )}
      <p>{tr(hasMatch ? 'note' : 'sample')}</p>
      {codes.map((code) => (
        <p key={code}>
          {tr('previous')} <b>{code}</b>{' '}
          {wallpapers.some((w) => w.code === code) && (
            <button className="link blue" onClick={() => change({ selected: code })}>
              {tr('reuse')}
            </button>
          )}
        </p>
      ))}
      {controls}
      <p>{tr('rollNote')}</p>
      <div className="products" role="group" aria-label={tr('materials')}>
        {list
          .filter((w, i) => all || i < 3 || w.id === paper.id)
          .map((w) => {
            const product = localizedProduct(w, lang)
            return (
              <button
                aria-pressed={paper.id === w.id}
                key={w.id}
                className="material"
                onClick={() => change({ selected: w.id })}
              >
                <span className="swatch" style={{ backgroundColor: w.hex }} />
                <span className="grow">
                  <strong>{product.name}</strong>
                  <small>
                    {product.brand} · {w.code}
                  </small>
                </span>
                <b>{money(lang, w.price)}</b>
              </button>
            )
          })}
      </div>
      <button className="link blue" aria-expanded={all} onClick={() => setAll(!all)}>
        {tr(all ? 'close' : 'show')} <ChevronRight size={16} />
      </button>
      <p>
        {finishLabel(paper.material, lang)} · {roll.widthCm} cm × {roll.lengthM.toLocaleString(lang)} m
      </p>
      <a href={paper.url} target="_blank" rel="noreferrer">
        {tr('real')} <ArrowUpRight size={15} />
      </a>
      <small>{tr('swatch')}</small>
    </Wrapper>
  )
}

const dims = [
  ['damageCm', 'cm', 1, 300, 1],
  ['width', 'm', 0.5, 12, 0.1],
  ['height', 'm', 1, 5, 0.1],
  ['depth', 'm', 0.5, 12, 0.1],
] as const
const rollDims = [
  ['widthCm', 'rollWidth', 'cm', 300],
  ['lengthM', 'rollLength', 'm', 100],
] as const
const scopes = ['patch', 'wall', 'room'] as const

export function Compare(props: WithPaper) {
  const { country } = useLocale()
  return <Comparison key={country + '-' + props.e.id} {...props} />
}

function PricePreview({
  imperial,
  currency,
  scope,
  measured,
  quantity,
}: {
  currency: string
  scope: Entry['scope']
  measured: boolean
  quantity: number
  imperial: boolean
}) {
  const { lang } = useLocale()
  const tr = copyFor(lang)
  const [unit, setUnit] = useState({ patch: '', roll: '' })
  const [fees, setFees] = useState({ patch: '', wall: '', room: '' })
  const field = scope === 'patch' ? 'patch' : 'roll'
  const value = unit[field],
    extra = fees[scope]
  const cost = simulateCost(currency, quantity, value, extra)
  const format = (n: number) => amount(n, currency, lang)
  return (
    <details className="detail noPrint">
      <summary>
        {tr('simulate')} · {currency}
      </summary>
      <div className="stack">
        <small>
          {tr(measured ? 'verified' : 'unverified')} · {tr(scope)}
        </small>
        {quantity > 0 ? (
          <>
            <label>
              {tr(scope === 'patch' ? 'patchPrice' : 'unitPrice')} ({currency})
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={18}
                value={value}
                onChange={(ev) => setUnit({ ...unit, [field]: ev.target.value })}
              />
            </label>
            <label>
              {tr('extras')} ({currency})
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={18}
                value={extra}
                onChange={(ev) => setFees({ ...fees, [scope]: ev.target.value })}
              />
            </label>
            <div aria-live="polite">
              {cost ? (
                <>
                  <p>
                    {tr('supplies')} ·{' '}
                    {field === 'roll' && format(Number(value.replace(',', '.'))) + ' × ' + quantity + ' = '}
                    <b>{format(cost.materials)}</b>
                  </p>
                  {cost.total === null ? (
                    <small>{tr('extrasHint')}</small>
                  ) : (
                    <strong>
                      {tr('total')} · {format(cost.total)}
                    </strong>
                  )}
                </>
              ) : (
                value.trim() && (
                  <p role="alert" className="warning">
                    {tr('invalidPrice')}
                  </p>
                )
              )}
            </div>
          </>
        ) : (
          <p>{tr(scope === 'patch' ? (imperial ? 'limitInches' : 'maxPatch') : 'rollCheck')}</p>
        )}
        <small>{tr('temp')}</small>
      </div>
    </details>
  )
}

function Comparison({ e, change, paper, editFirst }: WithPaper) {
  const { lang, country, t } = useLocale()
  const tr = copyFor(lang),
    kr = koreanMarket(country)
  const imperial = country === 'US' && e.units !== 'metric'
  const [localRoll, setRoll] = useState({ widthCm: 53, lengthM: 10 })
  const roll = kr ? koreanRoll(paper) : localRoll
  const estimates = kr ? estimateRepairs({ ...e.size, wallpaper: paper }) : []
  const selected = estimates.find((m) => m.id === e.scope)
  const qty = needed(e.size, e.scope, roll)
  const currency = kr ? '' : currencyFor(country)
  const number = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 4 })
  const labor =
    selected && qty && !selected.quoteOnly && e.scope !== 'patch'
      ? selected.low - qty.rolls * paper.price
      : undefined
  const tone = e.tone ?? e.diagnosis?.tone
  function scopeValue(scope: Entry['scope']) {
    const estimate = estimates.find((m) => m.id === scope)
    if (estimate && !estimate.quoteOnly) return money(lang, estimate.low) + ' – ' + money(lang, estimate.high)
    const quantity = needed(e.size, scope, roll)
    return !kr && quantity ? areaString(quantity.area, lang, imperial) : tr('onsite')
  }
  const dimensions =
    e.scope === 'patch'
      ? tr('damageCm') +
        ' ' +
        number(displayLength(e.size.damageCm, 'cm', imperial)) +
        ' ' +
        lengthUnit('cm', imperial)
      : [e.size.width, ...(e.scope === 'room' ? [e.size.depth] : []), e.size.height]
          .map((n) => number(displayLength(n, 'm', imperial)))
          .join(' × ') +
        ' ' +
        lengthUnit('m', imperial)
  const visibleDims = dims.filter(([key]) =>
    e.scope === 'patch'
      ? key === 'damageCm'
      : key === 'width' || key === 'height' || (key === 'depth' && e.scope === 'room'),
  )
  const measurements = (
    <details className="detail" open={editFirst}>
      <summary>
        {t(
          '우리 집 치수 입력하고 그림 보기',
          'Enter measurements and see the diagram',
          '寸法を入力して図を見る',
          '输入尺寸并查看示意图',
          'Introducir medidas y ver el dibujo',
          'Nhập số đo và xem sơ đồ',
        )}
      </summary>
      <p>{tr('measure')}</p>
      <div className="measures">
        {visibleDims.map(([key, unit, min, max, step]) => (
          <label key={key}>
            {tr(key)}
            <span>
              <input
                type="number"
                inputMode="decimal"
                aria-label={tr(key) + ' (' + lengthUnit(unit, imperial) + ')'}
                value={displayLength(e.size[key], unit, imperial) || ''}
                min={displayLength(min, unit, imperial)}
                max={displayLength(max, unit, imperial)}
                step={imperial ? 'any' : step}
                onChange={(ev) =>
                  change({
                    measured: false,
                    measuredScope: undefined,
                    size: {
                      ...e.size,
                      [key]: Math.min(
                        max,
                        Math.max(0, metricLength(Number(ev.target.value), unit, imperial)),
                      ),
                    },
                  })
                }
                onBlur={() => {
                  if (e.size[key] < min)
                    change({ measured: false, measuredScope: undefined, size: { ...e.size, [key]: min } })
                }}
              />
              {lengthUnit(unit, imperial)}
            </span>
          </label>
        ))}
      </div>
      <label className="consent dimensions">
        <input
          type="checkbox"
          checked={!!e.measured}
          onChange={(ev) =>
            change({ measured: ev.target.checked, measuredScope: ev.target.checked ? e.scope : undefined })
          }
        />
        {tr('measured')}
      </label>
      <output className="scopeRecalculated">
        {tr(e.scope)} · {tr(e.measured ? 'verified' : 'unverified')}
        <b>{scopeValue(e.scope)}</b>
      </output>
      <div className="drawing">
        <Schematic
          lang={lang}
          kind="wallpaper"
          scoped
          imperial={imperial}
          answer={e.answer}
          {...e.size}
          scope={e.scope}
          color={kr ? paper.hex : sampleColor(tone, e.hex)}
        />
      </div>
      <small>{tr('scale')}</small>
    </details>
  )
  return (
    <section className="panel compare costEase" data-edit-first={editFirst}>
      {editFirst && kr && measurements}
      <h2>{tr(kr ? 'compare' : 'wallpaperArea')}</h2>
      <p>
        {t(
          '수리할 범위를 하나 고르세요.',
          'Choose how much you want to repair.',
          '補修する範囲を一つ選んでください。',
          '请选择一个维修范围。',
          'Elige qué parte quieres reparar.',
          'Chọn một phạm vi sửa chữa.',
        )}
      </p>
      <p className="measureStatus">
        {tr(e.measured ? 'verified' : 'unverified')}
        {kr && ' · ' + finishLabel(paper.material, lang) + ' ' + paper.code}
      </p>
      {country === 'US' && (
        <div className="unitSwitch">
          <button aria-pressed={imperial} onClick={() => change({ units: 'imperial' })}>
            ft / in
          </button>
          <button aria-pressed={!imperial} onClick={() => change({ units: 'metric' })}>
            m / cm
          </button>
        </div>
      )}
      <div role="group" aria-label={tr(kr ? 'compare' : 'wallpaperArea')}>
        {scopes.map((scope) => (
          <button
            className="estimate"
            key={scope}
            aria-pressed={e.scope === scope}
            onClick={() => change(selectScope(e, scope))}
          >
            <span>
              <i aria-hidden="true" />
              {tr(scope)}
            </span>
            <b>{scopeValue(scope)}</b>
          </button>
        ))}
      </div>
      {kr && <small>{tr('priceDate')}</small>}
      <div className="detail" aria-live="polite">
        <p className="scopeSize">
          <b>{tr(e.scope)}</b> · {dimensions}
        </p>
        {!qty ? (
          <p>{tr(e.scope === 'patch' ? (imperial ? 'limitInches' : 'maxPatch') : 'rollCheck')}</p>
        ) : e.scope === 'patch' ? (
          <>
            <strong>
              {tr('spare')} · {number(displayLength(qty.side, 'cm', imperial))} ×{' '}
              {number(displayLength(qty.side, 'cm', imperial))} {lengthUnit('cm', imperial)}
            </strong>
            <p>
              {tr(imperial ? 'patchInches' : 'patchNote')} {kr && tr('patchCost')}
            </p>
          </>
        ) : (
          <>
            <strong>
              {tr('area')} · {areaString(qty.area, lang, imperial)}
            </strong>
            <p>
              {qty.rolls
                ? tr('strips') + ' ' + qty.strips + ' · ' + tr('rolls') + ' ' + qty.rolls
                : tr('rollCheck')}
            </p>
            <p>{tr(imperial ? 'geometryInches' : 'geometry')}</p>
            {selected?.quoteOnly && <p>{tr('limit')}</p>}
            {labor !== undefined && (
              <>
                <strong>
                  {tr('labor')} · {money(lang, labor)} + {tr('rolls')} {qty.rolls}–{qty.rolls + 1}
                </strong>
                <p>{tr('install')}</p>
              </>
            )}
          </>
        )}
        {selected && !selected.quoteOnly ? (
          <a href={selected.url} target="_blank" rel="noreferrer">
            {tr(e.scope === 'patch' ? 'glue' : 'work')} ↗
          </a>
        ) : (
          <p>{tr('localQuote')}</p>
        )}
      </div>
      {(!editFirst || !kr) && measurements}
      {!kr && e.scope !== 'patch' && (
        <>
          <small>{tr('rollConfig')}</small>
          <div className="measures">
            {rollDims.map(([key, label, unit, max]) => (
              <label key={key}>
                {tr(label)}
                <span>
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label={tr(label) + ' (' + lengthUnit(unit, imperial) + ')'}
                    value={displayLength(roll[key], unit, imperial) || ''}
                    min={displayLength(1, unit, imperial)}
                    max={displayLength(max, unit, imperial)}
                    step="any"
                    onChange={(ev) =>
                      setRoll({
                        ...localRoll,
                        [key]: Math.min(
                          max,
                          Math.max(0, metricLength(Number(ev.target.value), unit, imperial)),
                        ),
                      })
                    }
                  />
                  {lengthUnit(unit, imperial)}
                </span>
              </label>
            ))}
          </div>
        </>
      )}
      {currency && (
        <PricePreview
          imperial={imperial}
          currency={currency}
          scope={e.scope}
          measured={!!e.measured}
          quantity={qty ? (e.scope === 'patch' ? 1 : qty.rolls) : 0}
        />
      )}
    </section>
  )
}
