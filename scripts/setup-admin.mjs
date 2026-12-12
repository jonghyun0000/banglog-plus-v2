import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'
import { createHmac, randomBytes } from 'node:crypto'
mkdirSync('.local', { recursive: true, mode: 0o700 })
const path = '.local/runtime-secret'
if (!existsSync(path)) writeFileSync(path, randomBytes(32).toString('base64url'), { mode: 0o600, flag: 'wx' })
const admin = createHmac('sha256', readFileSync(path, 'utf8').trim()).update('admin').digest('base64url')
writeFileSync('.local/admin-access.txt', 'Banglog Plus · Admin\n\n' + admin + '\n', {
  mode: 0o600,
  flag: 'wx',
})
console.log('Created private .local/admin-access.txt')
