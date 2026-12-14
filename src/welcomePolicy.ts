export const welcomeKey = 'welcomeSeen'
export function showWelcome(hash: string, search: string, seen: string) {
  const demo = new URLSearchParams(search).get('demo')
  return (!hash || hash === '#home') && (demo === '1' || demo === 'manager' || seen !== '1')
}
