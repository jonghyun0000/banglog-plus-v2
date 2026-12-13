// Rebuild with node --import tsx scripts/resident-sources.ts after a source change.
// Only public identifiers and links go to the client. The corpus stays on the server.
import { writeFileSync } from 'node:fs'
import { library } from '../server/caseLibrary'
import { bases } from '../src/residentBasis'
const sources = Object.fromEntries(
  Object.entries(bases).flatMap(([name, basis]) =>
    basis.ids.map((id) => {
      const row = library[name.startsWith('kr') ? 'KR' : 'US-CA'].find((c) => c.id === id)
      if (!row) throw new Error('Missing citation ' + id)
      const { court, number, date, url } = row
      return [id, { court, number, date, url }]
    }),
  ),
)
writeFileSync(
  new URL('../src/residentSources.json', import.meta.url),
  JSON.stringify(sources, null, 2) + '\n',
)
