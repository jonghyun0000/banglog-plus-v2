import { useEffect, useRef, useState } from 'react'
import { LocateFixed, MapPin } from 'lucide-react'
import { useLocale, type Lang, translator } from './locale'
import { resolveLocation, type Area } from './geo'
import { standalone } from './standalone'

export function Locate({
  onPick,
  lang,
  compact = false,
}: {
  onPick?: (area: Area) => void
  lang?: Lang
  compact?: boolean
}) {
  const locale = useLocale()
  const t = translator(lang ?? locale.lang)
  const [status, set] = useState<'idle' | 'busy' | 'error'>('idle')
  const generation = useRef(0)
  useEffect(
    () => () => {
      generation.current++
    },
    [locale.country, locale.region],
  )
  if (standalone) return null
  const here = locale.region || locale.countryLabel
  if (compact && here)
    return (
      <button type="button" className="areaLink" onClick={locale.openSettings}>
        <MapPin size={16} />
        {here} · {t('변경', 'Change', '変更', '更改', 'Cambiar', 'Đổi')}
      </button>
    )
  function detect() {
    const id = ++generation.current
    set('busy')
    const fail = () => {
      if (id === generation.current) set('error')
    }
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (id !== generation.current) return
          void resolveLocation(coords)
            .then((area) => {
              if (id !== generation.current) return
              set('idle')
              const save = onPick ?? locale.applyArea
              save(area)
            })
            .catch(fail)
        },
        fail,
        { enableHighAccuracy: false, maximumAge: 60000, timeout: 12000 },
      )
    } catch {
      fail()
    }
  }
  return (
    <div className="locateArea noPrint">
      <button type="button" className="areaLink" disabled={status === 'busy'} onClick={detect}>
        <LocateFixed size={17} aria-hidden />
        {status === 'busy'
          ? t('위치 확인 중…', 'Locating…', '位置を確認中…', '定位中…', 'Localizando…', 'Đang định vị…')
          : t(
              '현재 위치로 집 설정',
              'Use current location for my home',
              '現在地を自宅に設定',
              '将当前位置设为家',
              'Usar mi ubicación como vivienda',
              'Dùng vị trí hiện tại cho nhà tôi',
            )}
      </button>
      {status === 'error' ? (
        <small role="alert">
          {t(
            '위치를 확인할 수 없어요. 지역을 직접 선택해 주세요.',
            'Location unavailable. Choose your area manually.',
            '現在地を取得できません。手動で選択してください。',
            '定位失败，请手动选择地区。',
            'Ubicación no disponible. Elige la zona manualmente.',
            'Không lấy được vị trí. Hãy chọn khu vực.',
          )}
          {!onPick && (
            <button type="button" className="areaLink" onClick={locale.openSettings}>
              {locale.settingsLabel}
            </button>
          )}
        </small>
      ) : (
        <small>
          {t(
            '한 번만 확인하고 이 기기에 지역명만 저장해요.',
            'One check. Only the area name is saved on this device.',
            '1回だけ確認し、地域名のみ端末に保存します。',
            '仅定位一次，设备只保存地区名。',
            'Una sola consulta. Solo se guarda la zona en este dispositivo.',
            'Chỉ định vị một lần, máy chỉ lưu tên khu vực.',
          )}
        </small>
      )}
    </div>
  )
}

export function CountryShortcuts({ className }: { className?: string }) {
  const { lang, t, applyArea } = useLocale()
  const countries = lang === 'ko' ? ['KR', 'US'] : ['US', 'KR']
  const labels: Record<string, string> = {
    US: t('미국', 'United States', 'アメリカ', '美国', 'Estados Unidos', 'Hoa Kỳ'),
    KR: t('대한민국', 'South Korea', '韓国', '韩国', 'Corea del Sur', 'Hàn Quốc'),
  }
  return countries.map((country, index) => (
    <button
      key={country}
      className={className && index ? className + ' secondary' : className}
      type="button"
      onClick={() => applyArea({ country, region: '' })}
    >
      {labels[country]}
    </button>
  ))
}
