import type { Lang } from './locale'
import type { Wallpaper } from './pricing'
import { local, type Six } from './market'

export const toneKeys = [
  '화이트',
  '아이보리',
  '크림',
  '베이지',
  '그레이',
  '웜그레이',
  '민트',
  '블루',
  '브라운',
]
export const textureKeys = ['무지', '직물', '회벽', '잔엠보', '실크', '합지', '나뭇결', '석재 무늬']
const colors: Record<string, string> = {
  화이트: '#fafafa',
  아이보리: '#f3ecdc',
  크림: '#f9f1d9',
  베이지: '#dacbb9',
  그레이: '#c6c6c6',
  웜그레이: '#c6bfb2',
  민트: '#c2e5d8',
  블루: '#a6cbe4',
  브라운: '#966849',
}
export function sampleColor(tone?: string, hex?: string) {
  return hex && /^#[\da-f]{6}$/i.test(hex) ? hex : (colors[tone ?? '아이보리'] ?? '#eeeae3')
}

const names: Six[] = [
  ['화이트', 'White', 'ホワイト', '白色', 'Blanco', 'Trắng'],
  ['아이보리', 'Ivory', 'アイボリー', '象牙白', 'Marfil', 'Trắng ngà'],
  ['크림', 'Cream', 'クリーム', '奶油色', 'Crema', 'Kem'],
  ['베이지', 'Beige', 'ベージュ', '米色', 'Beige', 'Be'],
  ['그레이', 'Gray', 'グレー', '灰色', 'Gris', 'Xám'],
  ['웜그레이', 'Warm gray', '暖色系グレー', '暖灰', 'Gris cálido', 'Xám ấm'],
  ['민트', 'Mint', 'ミント', '薄荷绿', 'Menta', 'Xanh bạc hà'],
  ['블루', 'Blue', 'ブルー', '蓝色', 'Azul', 'Xanh lam'],
  ['브라운', 'Brown', 'ブラウン', '棕色', 'Marrón', 'Nâu'],
  ['기타', 'Other', 'その他', '其他', 'Otro', 'Khác'],
  ['판단 어려움', 'Unsure', '不明', '不确定', 'No lo sé', 'Chưa rõ'],
  ['직접 선택', 'Sampled color', '写真から抽出', '照片取色', 'Color tomado', 'Màu đã lấy'],
  ['무지', 'Plain', '無地', '纯色', 'Liso', 'Trơn'],
  ['직물', 'Woven', '織物調', '织物纹', 'Tejido', 'Vân vải'],
  ['회벽', 'Plaster', '塗り壁調', '灰泥纹', 'Estuco', 'Vân vữa'],
  ['잔엠보', 'Fine embossing', '細かい凹凸', '细压纹', 'Relieve fino', 'Vân nổi nhỏ'],
  ['실크', 'Vinyl', 'ビニール', '乙烯基', 'Vinílico', 'Phủ vinyl'],
  ['합지', 'Paper', '紙製', '纸质', 'Papel', 'Giấy'],
  ['나뭇결', 'Wood grain', '木目調', '木纹', 'Veta de madera', 'Vân gỗ'],
  ['석재 무늬', 'Stone', '石目調', '石纹', 'Piedra', 'Vân đá'],
]
export function finishLabel(value: string, lang: Lang) {
  const chosen = names.find((r) => r[0] === value)
  return chosen ? local(lang, chosen) : lang === 'ko' ? value : '—'
}

const productNames: Record<string, [string, string, string, string, string]> = {
  '49611-01': [
    'Pure white plaster',
    '漆喰調 ピュアホワイト',
    '灰泥纹纯白',
    'Estuco blanco puro',
    'Vân vữa trắng tinh',
  ],
  '49581-02': [
    'Pale ivory',
    'ベーシック アイボリー',
    '基础款浅象牙白',
    'Marfil claro',
    'Trắng ngà nhạt',
  ],
  '49619-01': [
    'Milk cream weave',
    '格子織 ミルククリーム',
    '格纹奶油白',
    'Tejido crema',
    'Dệt ô màu kem sữa',
  ],
  '49611-03': ['Cream plaster', '漆喰調 クリーム', '灰泥纹奶油色', 'Estuco crema', 'Vân vữa màu kem'],
  '49615-03': [
    'Sunlit beige cotton',
    'コットン調 ベージュ',
    '棉纹暖米色',
    'Algodón beige cálido',
    'Vân bông be ấm',
  ],
  '49598-03': [
    'Mid-gray fabric',
    '布目調 ミドルグレー',
    '织物纹中灰',
    'Tejido gris medio',
    'Vân vải xám vừa',
  ],
  '49615-05': [
    'Sand gray cotton',
    'コットン調 サンドグレー',
    '棉纹沙灰',
    'Algodón gris arena',
    'Vân bông xám cát',
  ],
  '49577-18': [
    'Baby blue weave',
    '織物調 ベビーブルー',
    '织物纹浅蓝',
    'Tejido azul bebé',
    'Vân dệt xanh nhạt',
  ],
  '49617-04': [
    'Sky mint fabric',
    '布目調 スカイミント',
    '织物纹薄荷绿',
    'Tejido verde menta',
    'Vân vải xanh bạc hà',
  ],
  '82601-01': [
    'Pure white relief',
    '塗り壁調 ピュアホワイト',
    '立体灰泥纹纯白',
    'Relieve blanco puro',
    'Vân nổi trắng tinh',
  ],
  'PR002-12': [
    'Cream white plaster',
    '塗り壁調 クリームホワイト',
    '灰泥纹奶白',
    'Estuco blanco crema',
    'Vân vữa trắng kem',
  ],
  'PR002-02': ['Beige plaster', '塗り壁調 ベージュ', '灰泥纹米色', 'Estuco beige', 'Vân vữa màu be'],
  'PR002-13': [
    'Pale gray plaster',
    '塗り壁調 ライトグレー',
    '灰泥纹浅灰',
    'Estuco gris claro',
    'Vân vữa xám nhạt',
  ],
  'PR057-02': [
    'Gray wool bouclé',
    'ブークレ グレーウール',
    '灰色卷毛织纹',
    'Bucle de lana gris',
    'Vân len xám',
  ],
}
export function localizedProduct(paper: Wallpaper, lang: Lang) {
  const labels = productNames[paper.code]
  return {
    name: labels ? local(lang, [paper.name, ...labels]) : paper.code,
    brand: lang === 'ko' ? paper.brand : 'LX Z:IN',
  }
}
