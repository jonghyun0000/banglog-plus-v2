import type { Area, UsArea } from './geo'
import { connectedHome } from './connection'
import { createContext, useContext } from 'react'
import { regions, currencyFor } from './countries'
import type { Entry } from './state'

export const names = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
  zh: '简体中文',
  es: 'Español',
  vi: 'Tiếng Việt',
} as const
export type Lang = keyof typeof names
export const langs = Object.keys(names) as Lang[]
export type Words = [string, string, string, string, string, string]
export const translator =
  (lang: Lang) =>
  (...words: Words) =>
    words[langs.indexOf(lang)]
export const tag = (lang: Lang) => (lang === 'zh' ? 'zh-Hans' : lang)
export function selectLanguage(...options: (string | null | undefined)[]): Lang {
  for (const option of options) {
    const id = option?.split(/[-_]/)[0]?.toLowerCase()
    if (id && Object.hasOwn(names, id)) return id as Lang
  }
  return 'en'
}
function storageKey(key: string) {
  const home = ['rooms', 'country', 'region', 'regionCountry', 'caseScope'].includes(key) && connectedHome()
  return 'banglog.v3.' + key + (home ? '.' + home.id : '')
}
export function getSetting(key: string) {
  try {
    return localStorage.getItem(storageKey(key)) || ''
  } catch {
    return ''
  }
}
export function setSetting(key: string, value: string) {
  try {
    localStorage.setItem(storageKey(key), value)
    return true
  } catch {
    return false
  }
}
export function getCountry() {
  const id = getSetting('country')
  return regions.has(id) ? id : ''
}
export const initialLang = () =>
  selectLanguage(new URLSearchParams(location.search).get('lang'), getSetting('lang'))
export function entryCurrency(e: Entry, country: string) {
  return (
    e.currency || (e.actualCost !== undefined || e.quotes?.some((q) => q.cost) ? 'KRW' : currencyFor(country))
  )
}
export function amount(value: number, code: string, lang: Lang) {
  return new Intl.NumberFormat(tag(lang), {
    style: 'currency',
    currency: code,
    currencyDisplay: 'code',
  }).format(value)
}
export function makeLocale(
  lang: Lang,
  country: string,
  openSettings: () => void,
  region = '',
  applyArea: (area: Area) => void = () => {},
  area?: UsArea,
) {
  const t = translator(lang)
  return {
    lang,
    country,
    openSettings,
    region,
    applyArea,
    area,
    t,
    brand: lang === 'ko' ? '방로그' : 'Banglog',
    countryLabel: country ? new Intl.DisplayNames([tag(lang)], { type: 'region' }).of(country) : '',
    settingsLabel: t(
      '언어와 지역',
      'Language & region',
      '言語と地域',
      '语言和地区',
      'Idioma y región',
      'Ngôn ngữ và khu vực',
    ),
    closeLabel: t('닫기', 'Close', '閉じる', '关闭', 'Cerrar', 'Đóng'),
    cancel: t('취소', 'Cancel', 'キャンセル', '取消', 'Cancelar', 'Hủy'),
    photoLabel: t('사진 찍기', 'Take a photo', '写真を撮る', '拍照', 'Tomar una foto', 'Chụp ảnh'),
    uploadLabel: t('사진 선택', 'Choose a photo', '写真を選ぶ', '选择照片', 'Elegir una foto', 'Chọn ảnh'),
    textLabel: t(
      '증상 설명하기',
      'Describe the issue',
      '症状を入力',
      '描述问题',
      'Describir el problema',
      'Mô tả vấn đề',
    ),
    privacyLabel: t(
      '사진 및 개인정보',
      'Photos & privacy',
      '写真とプライバシー',
      '照片与隐私',
      'Fotos y privacidad',
      'Ảnh và quyền riêng tư',
    ),
    saveLabel: t('기록 저장', 'Save report', '記録を保存', '保存记录', 'Guardar informe', 'Lưu hồ sơ'),
    recordError: t(
      '브라우저 저장 공간과 권한을 확인해 주세요.',
      'Check browser storage and permissions.',
      'ブラウザの空き容量と権限をご確認ください。',
      '请检查浏览器存储空间和权限。',
      'Revisa el almacenamiento y los permisos del navegador.',
      'Hãy kiểm tra dung lượng và quyền của trình duyệt.',
    ),
    imageError: t(
      '25MB 이하의 선명한 JPG, PNG 또는 WebP 사진을 선택해 주세요.',
      'Choose a clear JPG, PNG or WebP photo up to 25 MB.',
      '25MB以下の鮮明なJPG、PNG、WebP写真を選んでください。',
      '请选择不超过25MB的清晰JPG、PNG或WebP照片。',
      'Elige una foto clara en JPG, PNG o WebP de hasta 25 MB.',
      'Chọn ảnh JPG, PNG hoặc WebP rõ nét, tối đa 25 MB.',
    ),
    exampleLabel: t('예시', 'Example', '例', '示例', 'Ejemplo', 'Ví dụ'),
    doneLabel: t('수리 완료', 'Repaired', '修理済み', '已修复', 'Reparado', 'Đã sửa'),
    retryLabel: t(
      '다른 사진 선택',
      'Choose another photo',
      '写真を選び直す',
      '重新选择照片',
      'Elegir otra foto',
      'Chọn ảnh khác',
    ),
  }
}
export const LocaleContext = createContext(makeLocale(selectLanguage(), '', () => {}))
export const useLocale = () => useContext(LocaleContext)
