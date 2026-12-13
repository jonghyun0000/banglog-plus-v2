import { langs, translator, type Lang } from './locale'

export function commonRooms(lang: Lang) {
  const t = translator(lang)
  return [
    t('거실', 'Living room', 'リビング', '客厅', 'Sala', 'Phòng khách'),
    t('주방', 'Kitchen', 'キッチン', '厨房', 'Cocina', 'Bếp'),
    t('욕실', 'Bathroom', '浴室', '浴室', 'Baño', 'Phòng tắm'),
    t('침실', 'Bedroom', '寝室', '卧室', 'Dormitorio', 'Phòng ngủ'),
    t('현관', 'Entry', '玄関', '玄关', 'Entrada', 'Lối vào'),
    t('베란다', 'Balcony', 'ベランダ', '阳台', 'Balcón', 'Ban công'),
  ]
}

// Translate only exact matches to a preset. Leave custom room identifiers intact.
const index = new Map(
  langs.flatMap((lang) => commonRooms(lang).map((room, i) => [room.toLowerCase(), i] as const)),
)
export function roomName(value: string | undefined, lang: Lang) {
  const raw = value?.trim() ?? ''
  const i = index.get(raw.toLowerCase())
  return i === undefined ? raw : commonRooms(lang)[i]
}
