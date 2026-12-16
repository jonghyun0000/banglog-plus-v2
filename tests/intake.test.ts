import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { createDiagnosisHandler } from '../server/diagnosis'
import { analyzeTextSignals } from '../src/triageSignals'
import { intakeSchema } from '../server/intake'
import { mac } from '../server/store'
import { processWork } from '../server/work'
import type { Inbox, OfficeListing } from '../src/connection'
import { IntakeForm, IntakeSummary } from '../src/IntakeUI'
import { intakeQuestion, selectedIntake, type Intake } from '../src/intake'
import { LocaleContext, langs, makeLocale } from '../src/locale'
import { entry, example } from '../src/state'
import type { Room } from '../src/workModel'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.NODE_ENV = 'test'
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')

test('one bounded dispatch gap comes from the same consented photo or text request', async (t) => {
  let count = 0
  const handler = createDiagnosisHandler({
    apiKey: 'test',
    transport: async (_url, init) => {
      const body = JSON.parse(String(init?.body))
      assert.equal(body.store, false)
      assert.ok(body.text.format.schema.required.includes('dispatchGap'))
      count++
      const reading =
        body.text.format.name === 'finish_observation'
          ? {
              quality: 'clear',
              sign: 'wallpaper_tear',
              hazard: 'none',
              reported: 'none',
              tone: '베이지',
              texture: '잔엠보',
              box: { x: 60, y: 20, width: 24, height: 10 },
              dispatchGap: 'room',
            }
          : { topic: 'washer', hazard: 'none', area: '세탁실', pattern: '미상', dispatchGap: 'model' }
      return Response.json({
        id: 'resp_intake',
        status: 'completed',
        output: [
          {
            type: 'message',
            role: 'assistant',
            status: 'completed',
            id: 'msg_intake',
            content: [{ type: 'output_text', text: JSON.stringify(reading), annotations: [] }],
          },
        ],
      })
    },
  })
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
  })
  const addr = server.address()
  assert.ok(addr && typeof addr !== 'string')
  async function call(route: string, fields: object) {
    const res = await fetch('http://127.0.0.1:' + (addr as { port: number }).port + '/api/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, consent: true }),
    })
    assert.equal(res.status, 200)
    return res.json()
  }
  const jpeg = await sharp('public/images/wallpaper.webp').resize(120, 90).jpeg().toBuffer()
  const { diagnosis } = await call('diagnose', { image: 'data:image/jpeg;base64,' + jpeg.toString('base64') })
  const { advice } = await call('advice', {
    note: 'The washing machine in the laundry room stops on the spin cycle every time. No leaking or burning smell.',
  })
  assert.equal(intakeQuestion({ ...entry('fixture', 'advice'), advice }), 'model')
  assert.equal(intakeQuestion({ ...entry('wallpaper', 'photo'), diagnosis }), 'room')
  assert.equal(intakeQuestion({ ...entry('wallpaper', 'photo'), room: '주방', diagnosis }), undefined)
  assert.equal(count, 2)
})

test('the intake check never copies private notes or duplicates answered or unsafe questions', () => {
  const e = example('leak')
  e.note = 'PRIVATE 1234'
  e.room = 'PRIVATE 5678'
  assert.equal(intakeQuestion(e), 'room')
  const stale = selectedIntake(e, { question: 'model', answer: 'PRIVATE 9999', availability: 'weekdayPM' })
  assert.equal(stale?.question, 'room')
  assert.equal(stale?.access, undefined)
  assert.doesNotMatch(JSON.stringify(stale), /PRIVATE/)
  e.diagnosis!.dispatchGap = 'none'
  assert.equal(selectedIntake(e, {}), undefined)
  e.diagnosis!.dispatchGap = 'extent'
  e.diagnosis!.urgent = true
  assert.equal(intakeQuestion(e), undefined)
})

const intake: Intake = {
  question: 'room',
  answer: 'kitchen',
  availability: 'weekdayPM',
  access: 'coordinate',
}
test('visit preference never authorizes entry, and invalid, cross-question and control values fail', () => {
  for (const invalid of [
    { access: 'allow' },
    { entryConsent: true },
    { question: 'access' },
    { availability: 'anyTime' },
    { question: 'room', answer: 'constant' },
    { question: 'model', answer: 'A\u202eB' },
    { answer: 'kitchen' },
  ])
    assert.equal(intakeSchema.safeParse(invalid).success, false)
  assert.deepEqual(intakeSchema.parse({ availability: 'weekdayPM' }), { availability: 'weekdayPM' })
})

test('both office and direct tickets retain intake data for management and hide it from vendor links', async () => {
  const data = { brief: 'Spot', kind: 'leak', scope: 'visit', consent: true, intake }
  const direct = (await processWork({
    action: 'create',
    payload: { ...data, city: 'San Jose', country: 'US', currency: 'USD', trial: false, stats: false },
  })) as Room
  const office = (await processWork({
    action: 'homeIssue',
    auth: mac('admin'),
    payload: { unit: '4A', office: { country: 'US', city: 'San Jose', building: 'Test' } },
  })) as OfficeListing
  const qr = (await processWork({
    action: 'homeSend',
    auth: office.units[0].key,
    payload: { ...data, request: randomUUID() },
  })) as Room
  const inbox = (await processWork({ action: 'homeDesk', auth: office.desk })) as Inbox
  assert.doesNotMatch(JSON.stringify(inbox), /kitchen|weekdayPM|coordinate/)
  for (const room of [direct, qr]) {
    assert.deepEqual(room.ticket.intake, intake)
    const manager = (await processWork({
      action: 'read',
      auth: room.invites?.manager ?? inbox.requests[0].access,
    })) as Room
    const vendor = (await processWork({ action: 'read', auth: room.invites!.tech })) as Room
    assert.deepEqual(manager.ticket.intake, intake)
    assert.equal(manager.ticket.appointment, undefined)
    assert.equal(vendor.ticket.intake, undefined)
  }
})

test('intake controls and manager summaries use the chosen locale in all six languages', () => {
  const e = entry('fixture', 'manual')
  for (const lang of langs) {
    const html = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'US', () => {}) },
        h(IntakeForm, { e, value: intake, change: () => {}, busy: false }),
        h(IntakeSummary, { intake }),
      ),
    )
    if (lang !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
    if (lang === 'en') assert.match(html, /Weekday afternoons/)
    if (lang === 'es') assert.match(html, /Entre semana por la tarde/)
    assert.doesNotMatch(html, /undefined/)
  }
})

test('an unanswered intake question is offered in resident language once across refresh and translation', async () => {
  const request = {
    kind: 'fixture',
    brief: 'Help',
    country: 'US',
    currency: 'USD',
    city: 'San Jose',
    language: 'es',
    scope: 'visit',
    trial: false,
    stats: false,
    consent: true,
    intake: { question: 'room' },
  }
  const room = (await processWork({ action: 'create', payload: request })) as Room
  const auth = room.invites!.manager
  async function preview(ko = false) {
    const { ticket } = (await processWork({ action: 'read', auth })) as Room
    return renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(ko ? 'ko' : 'en', 'US', () => {}) },
        h(IntakeSummary, { intake: ticket.intake, followUp: { ticket, busy: false, save: () => {} } }),
      ),
    )
  }
  const first = await preview()
  const text = '¿En qué zona ocurre?'
  assert.ok(first.includes(text))
  assert.match(first, /Send this question/)
  const message = (await processWork({
    action: 'respond',
    auth,
    payload: { text, clarify: true },
    rev: room.ticket.rev,
  })) as Room
  assert.equal(message.ticket.clarificationCount, 1)
  assert.match(await preview(), /Question sent/)
  assert.doesNotMatch(await preview(true), /<button/)
  await assert.rejects(
    processWork({ action: 'respond', auth, payload: { text, clarify: true }, rev: room.ticket.rev }),
  )
  await processWork({
    action: 'privateMessage',
    auth: room.access,
    payload: 'En la sala',
    rev: message.ticket.rev,
  })
  const replied = await preview()
  assert.match(replied, /Resident replied/)
  assert.doesNotMatch(replied, /<button/)
  const vendor = (await processWork({ action: 'read', auth: room.invites!.tech })) as Room
  assert.deepEqual(vendor.ticket.messages, [])
})

test('explicitly denied paired symptoms do not hide the appliance question or a new hazard', () => {
  for (const text of ['No leaking or burning smell.', 'No leaks or smoke', 'No smoke or burning smell.'])
    assert.equal(analyzeTextSignals(text).urgent, 'none', text)
  for (const text of [
    'No leaking but a burning smell.',
    'No leaks or smoke, but I smell gas.',
    'No leaking or burning smell. Now there is smoke.',
    'No leaking or smoke was seen earlier but there is a burning smell now.',
  ])
    assert.equal(analyzeTextSignals(text).urgent, 'gas_smoke', text)
  assert.equal(
    analyzeTextSignals('No leaking or burning smell, but sparks at the outlet.').urgent,
    'electrical',
  )
})
