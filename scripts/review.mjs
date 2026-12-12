// Rebuild the offline, multilingual report from the dated, anonymized example runs.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=JSON.parse(readFileSync('docs/astra63.json','utf8'))
const src=f=>'data:image/'+(f.endsWith('svg')?'svg+xml':'webp')+';base64,'+readFileSync('public/'+f).toString('base64')
const replay=JSON.parse(readFileSync('src/replay.json','utf8'))
for (const row of data){
 assert.equal(row.model,'gpt-6.3-astra')
 assert.equal(row.match,row.expected===row.observed&&row.condition===row.outcome)
 row.photo=src('images/'+row.name+'.webp')
 const cached=replay[row.name]
 if(cached?.ms===row.ms)row.box=cached.diagnosis.box
}
assert.equal(data.length,8)
const html=readFileSync('scripts/review.template.html','utf8')
.replaceAll('LOGO_URI',src('logo.svg'))
.replace('DATA_ROWS',()=>JSON.stringify(data))
writeFileSync('outputs/01a265c6-34a7-7d02-9300-cb9614dc5f05/Astra-6.3.html',html)
