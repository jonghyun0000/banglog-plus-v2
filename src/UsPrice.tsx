import { ArrowUpRight } from 'lucide-react'
import type { Kind } from './guide'
import { useLocale } from './locale'
import { overseasMap } from './market'
import { usCosts, bea } from './usCosts'
import { Locate } from './Locate'
import { type UsArea } from './geo'

export function UsPrice({
  kind,
  answer,
  brief = false,
  area: override,
}: {
  kind: Kind
  answer: number
  brief?: boolean
  area?: UsArea | null
}) {
  const { country, region, area: current, lang, t } = useLocale()
  const area = override === undefined ? current : (override ?? undefined)
  const [offer, provider] = usCosts(kind, answer, lang, area)
  if (country !== 'US' || !offer) return null
  const map = area && area.region.length > 2 ? overseasMap('US', area.region, kind) : ''
  const sources = (
    <div className="rateSources">
      <div>
        <a href={offer.url} target="_blank" rel="noreferrer">
          {offer.source} ↗
        </a>
        {offer.index && (
          <>
            {' '}
            · {offer.base} ×{' '}
            <a href={bea} target="_blank" rel="noreferrer">
              BEA 2025 ({offer.index} / 100) ↗
            </a>
          </>
        )}
      </div>
      {provider && (
        <div>
          <a href={provider.url} target="_blank" rel="noreferrer">
            {provider.source} ↗
          </a>{' '}
          · {provider.label} <b>{provider.price}</b> <small>{provider.note}</small>
        </div>
      )}
      <small>
        {t(
          '예산용 참고가예요. 금액을 합산하지 마세요. 방문비와 추가 공사는 업체에 확인하세요.',
          'For budgeting only. Do not add prices. Confirm call-out fees and extra work with the provider.',
          '予算の目安です。合算せず出張費・追加作業は業者に確認してください。',
          '仅供预算，请勿相加。请向商家确认上门费和额外工程。',
          'Solo orientativo. No sumes importes. Confirma desplazamientos y extras.',
          'Chỉ để dự trù. Không cộng giá. Hỏi phí đi lại và phần việc thêm.',
        )}
      </small>
    </div>
  )
  return (
    <div className="usPrice">
      {brief && (region.length > 2 ? <Locate compact /> : <Locate />)}
      <div className="usRange">
        <span>{offer.label}</span>
        <b>{offer.price}</b>
      </div>
      <small>
        USD · {area && (!brief || region.length <= 2) ? area.region + ' · ' : ''}
        {offer.note}
      </small>
      {brief ? (
        <details>
          <summary>
            {provider?.source === 'One Time Plumbing'
              ? t(
                  '업체 공개 요금과 출처',
                  'Provider price and sources',
                  '業者料金と出典',
                  '商家报价和来源',
                  'Tarifa y fuentes',
                  'Giá công khai và nguồn',
                )
              : t('가격 근거', 'Price sources', '料金の根拠', '价格依据', 'Fuentes del precio', 'Nguồn giá')}
          </summary>
          {sources}
        </details>
      ) : (
        sources
      )}
      {map && (
        <a href={map} target="_blank" rel="noreferrer">
          {t(
            '이 지역 업체 지도에서 보기',
            'Find local providers on Maps',
            '地図で近くの業者を探す',
            '在地图上查看附近商家',
            'Ver profesionales en el mapa',
            'Xem thợ trên bản đồ',
          )}{' '}
          <ArrowUpRight size={14} />
        </a>
      )}
    </div>
  )
}
