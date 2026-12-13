import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Limit, mac } from '../server/store'
import { processWork } from '../server/work'
import { LocaleContext, langs, makeLocale } from '../src/locale'
import { Stages, stageTitle } from '../src/Stages'
import {
  firstVisit,
  groupAlerts,
  nextStage,
  rates,
  restorationSteps,
  ticketTotal,
  type Room,
  type Access,
  type Ticket,
} from '../src/workModel'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'

const newRequest = {
  brief: 'Water stain',
  city: 'San Jose',
  country: 'US',
  currency: 'USD',
  kind: 'leak',
  predicted: 'moisture',
  model: 'test-model',
  scope: 'visit',
  stats: true,
  trial: false,
  consent: true,
}
const bid = { name: 'Provider A', price: 95, scope: 'Inspection', date: '2027-01-09' }
const report = { trade: 'leak', total: 70.1, cause: 'Pipe connection', fix: 'Inspected supply' }
async function request(action: string, auth?: Access, payload?: unknown, rev?: number) {
  return (await processWork({ action, auth, payload, rev })) as Room
}
const denied = (status: number) => (error: unknown) => error instanceof Limit && error.status === status

test('입주자가 각 단계별 결과를 확인하고 다음 업체를 선정한다. 이전 업체는 새 단계의 기록과 견적에 접근할 수 없다', async () => {
  let room = await request('create', undefined, newRequest)
  const owner = room.access,
    manager = room.invites!.manager!
  const send = async (action: string, auth: Access, payload?: unknown) => {
    room = await request(action, auth, payload, room.ticket.rev)
    return room
  }
  const firstTech = room.invites!.tech!
  await assert.rejects(request('plan', firstTech, restorationSteps, room.ticket.rev), denied(403))
  for (const wrong of [['repair'], ['repair', 'inspect'], ['inspect', 'inspect']]) {
    await assert.rejects(request('plan', owner, wrong, room.ticket.rev), denied(400))
  }
  await send('plan', manager, restorationSteps)
  await send('message', owner, 'Notice on first stage only')
  const latestTechs: Access[] = []
  for (const [i, step] of restorationSteps.entries()) {
    await send('read', manager)
    assert.equal(room.ticket.plan?.[i], step)
    assert.equal(room.ticket.stage, i)
    assert.equal(room.ticket.status, 'open')
    assert.equal(room.ticket.completedAt, undefined)
    assert.equal(room.ticket.bids.length, 0)
    const tech = room.invites!.tech!
    for (const expired of latestTechs) {
      await assert.rejects(request('read', expired), denied(403))
      await assert.rejects(request('bid', expired, bid, room.ticket.rev), denied(403))
    }
    latestTechs.push(tech)
    const techView = await send('read', tech)
    assert.equal(techView.ticket.model, undefined)
    assert.equal(techView.ticket.history, undefined)
    assert.equal(techView.ticket.visitProvider, undefined)
    assert.equal(room.ticket.messages.length, i === 0 ? 1 : 0)
    await send('bid', tech, { ...bid, name: 'Provider ' + i })
    await assert.rejects(request('plan', manager, [], room.ticket.rev), denied(403))
    await send('assign', manager, room.ticket.bids[0].id)
    await send('visit', tech, {
      ...report,
      trade: i === 3 ? 'wallpaper' : 'leak',
      total: i === 3 ? 25.2 : 70.1,
    })
    await send('read', owner)
    const at = room.ticket.submittedAt
    assert.ok(at)
    assert.equal(nextStage(room.ticket), restorationSteps[i + 1])
    await assert.rejects(request('confirm', manager, true, room.ticket.rev), denied(403))
    await send('confirm', owner, true)
    if (i < 3) {
      assert.equal(room.ticket.history?.[i].at, at)
      assert.equal(room.ticket.history?.[i].provider?.name, 'Provider ' + i)
      assert.equal(room.ticket.history?.[i].step, step)
      assert.equal(room.ticket.history?.[i].confirmed, true)
      assert.equal(room.ticket.visit, undefined)
      assert.equal(room.ticket.submittedAt, undefined)
      assert.equal(room.ticket.confirmed, undefined)
      assert.equal(room.ticket.status, 'open')
    }
  }
  assert.equal(room.ticket.status, 'closed')
  assert.ok(room.ticket.completedAt)
  assert.equal(room.ticket.visit?.trade, 'wallpaper')
  assert.equal(firstVisit(room.ticket)?.trade, 'leak')
  assert.equal(ticketTotal(room.ticket), 235.5)
  await send('evidence', owner, { paid: 235.5, currency: 'USD', pair: true, receipt: 235.5 })
  assert.ok(room.ticket.evidence)
  await send('read', latestTechs[3])
  assert.equal(room.ticket.evidence, undefined)
  const admin: Access = { ...owner, role: 'admin', key: mac('admin') }
  await send('review', admin, true)
  assert.equal(rates([room.ticket], { ...room.ticket, kind: 'wallpaper' }).n, 0)
  for (const lang of langs) {
    const ui = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'US', () => {}) },
        h(Stages, { room, busy: false, save: () => {} }),
      ),
    )
    assert.match(ui, /Provider 0/)
    assert.match(ui, /235[,.]5/)
    for (const key of restorationSteps) assert.ok(ui.includes(stageTitle(key, lang)))
    if (lang !== 'ko') assert.doesNotMatch(ui, /[가-힣]/)
  }
})

test('재점검 전 현장 기록을 보관하고 수정한 금액만 합산한다', async () => {
  const room = await request('create', undefined, newRequest)
  const owner = room.access,
    tech = room.invites!.tech!
  const b = await request('bid', tech, bid, 1)
  await request('assign', owner, b.ticket.bids[0].id, 2)
  const first = await request('visit', tech, report, 3)
  const retry = await request('confirm', owner, false, 4)
  assert.equal(retry.ticket.status, 'assigned')
  assert.equal(retry.ticket.visit, undefined)
  assert.equal(retry.ticket.completedAt, undefined)
  assert.equal(retry.ticket.history?.[0].confirmed, false)
  assert.equal(retry.ticket.history?.[0].provider?.name, bid.name)
  assert.deepEqual(retry.ticket.history?.[0].visit, report)
  assert.equal(retry.ticket.history?.[0].at, first.ticket.submittedAt)
  assert.equal(ticketTotal(retry.ticket), 0)
  const replacement = { ...report, trade: 'drain', total: 12.3 }
  await request('visit', tech, replacement, 5)
  const closed = await request('confirm', owner, true, 6)
  assert.equal(ticketTotal(closed.ticket), 12.3)
  assert.equal(firstVisit(closed.ticket)?.trade, 'drain')
  assert.deepEqual(closed.ticket.history?.[0].visit, report)
})

test('관리실이 다르면 건물 이름이 같아도 신고를 합치지 않는다', () => {
  const base: Ticket = {
    ...newRequest,
    kind: 'leak',
    predicted: 'leak',
    building: 'A',
    bids: [],
    messages: [],
    status: 'open',
    id: 'A',
    rev: 1,
    epoch: 0,
    created: Date.now(),
    updated: Date.now(),
  }
  assert.equal(
    groupAlerts([
      { ...base, officeId: 'x' },
      { ...base, id: 'B', officeId: 'y' },
    ]).length,
    0,
  )
  assert.equal(
    groupAlerts([
      { ...base, officeId: 'x' },
      { ...base, id: 'B', officeId: 'x' },
    ]).length,
    1,
  )
})

test('업체 링크를 초기화한 뒤에도 이전 방문과 업체가 남고 새 업체에는 노출되지 않는다', async () => {
  const { access: owner, invites } = await request('create', undefined, newRequest)
  const original = invites!.tech!
  const priced = await request('bid', original, bid, 1)
  await request('assign', owner, priced.ticket.bids[0].id, 2)
  await request('visit', original, report, 3)
  const reset = await request('reissue', owner, undefined, 4)
  assert.equal(reset.invites?.tech, undefined)
  assert.equal(reset.ticket.visitProvider?.name, bid.name)
  await assert.rejects(request('read', original), denied(403))
  const review = await request('confirm', owner, false, 5)
  assert.equal(review.ticket.status, 'open')
  assert.equal(review.ticket.history?.[0].provider?.name, bid.name)
  assert.equal(review.ticket.history?.[0].visit.cause, report.cause)
  const replacement = await request('read', review.invites!.tech!)
  assert.equal(replacement.ticket.history, undefined)
  assert.equal(replacement.ticket.visitProvider, undefined)
  assert.equal(replacement.ticket.visit, undefined)
  assert.equal(replacement.ticket.bids.length, 0)
  assert.doesNotMatch(JSON.stringify(replacement), /Provider A|Pipe connection/)
})
