export const welcomeKey = 'welcomeSeen'
export function showWelcome(hash: string, search: string, seen: string) {
  return (!hash || hash === '#home') && (new URLSearchParams(search).get('demo') === '1' || seen !== '1')
}
