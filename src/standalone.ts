// The portable edition loads the exact same views and never calls the diagnosis server.
export const standalone =
  typeof document !== 'undefined' &&
  (location.protocol === 'file:' || document.querySelector('meta[name="banglog-demo"]') !== null)
const embedded: Record<string, string> = standalone
  ? JSON.parse(document.getElementById('banglog-assets')?.textContent || '{}')
  : {}
export function asset(path: string) {
  return Object.hasOwn(embedded, path) ? embedded[path] : path
}
