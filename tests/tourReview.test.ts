import assert from 'node:assert/strict'
import { test } from 'node:test'
import { langs } from '../src/locale'
import { example } from '../src/state'
import { demoAmounts, nextDemo, receiveSample, visitSlot } from '../src/tourTicket'
import { officeTask, type Ticket } from '../src/workModel'
import { taskText } from '../src/officeTaskText'

test('sample visit preference is independent from entry and tied to the selected provider', () => {
  for (const lang of langs) {
    const base = receiveSample(example('leak'), lang)
    const preferred = nextDemo(base, { type: 'prefer', id: 'B' })
    const submitted = nextDemo(preferred, { type: 'receive', ticket: receiveSample(example('leak'), lang) })
    assert.equal(submitted.checkedAccess, false)
    assert.equal(submitted.preferred, 'B')
    assert.equal(visitSlot(submitted).price, 350)
    const checked = nextDemo(submitted, { type: 'toggleAccess' })
    assert.equal(checked.checkedAccess, true)
    assert.equal(nextDemo(checked, { type: 'toggleAccess' }).checkedAccess, false)
    const draft = nextDemo(checked, { type: 'review' })
    const pending = nextDemo(draft, { type: 'requestApproval' })
    for (const s of [draft, pending, nextDemo(pending, { type: 'decline' })]) {
      assert.equal(nextDemo(s, { type: 'assign' }), s)
      assert.equal(nextDemo(s, { type: 'pick', id: 'A' }), s)
    }
    assert.equal(nextDemo(pending, { type: 'exempt' }), pending)
    assert.equal(nextDemo(draft, { type: 'exempt' }).status, 'assigned')
    const accepted = nextDemo(pending, { type: 'approve' })
    const assigned = nextDemo(accepted, { type: 'assign' })
    assert.equal(assigned.status, 'assigned')
    const rescheduled = nextDemo(assigned, { type: 'reschedule' })
    assert.notEqual(visitSlot(rescheduled).date, visitSlot(assigned).date)
    assert.equal(nextDemo(rescheduled, { type: 'edit' }).approval, undefined)
    assert.deepEqual(visitSlot(nextDemo(rescheduled, { type: 'reschedule' })), visitSlot(assigned))
    assert.deepEqual(nextDemo(rescheduled, { type: 'reset', ticket: base }), base)
  }
})

test('resident review is separate from the correction loop and the final office approval', () => {
  for (const answer of [0, 1])
    for (const id of ['A', 'B'] as const) {
      const ticket = receiveSample({ ...example('leak'), answer }, 'en')
      const picked = nextDemo(ticket, { type: 'pick', id })
      const draft = nextDemo(picked, { type: 'review' })
      const assigned = nextDemo(draft, { type: 'exempt' })
      const visit = nextDemo(assigned, { type: 'report' })
      assert.equal(nextDemo(visit, { type: 'approveInvoice' }), visit)
      const resident = nextDemo(visit, { type: 'confirm' })
      assert.equal(resident.invoice, 'flagged')
      const quote = visitSlot(picked).price
      assert.deepEqual(demoAmounts(resident), { quote, total: quote + 45, extra: 45 })
      assert.equal(nextDemo(resident, { type: 'correctInvoice' }), resident)
      const returned = nextDemo(resident, { type: 'returnInvoice' })
      assert.equal(nextDemo(returned, { type: 'approveInvoice' }), returned)
      const revised = nextDemo(returned, { type: 'correctInvoice' })
      const filed = nextDemo(revised, { type: 'approveInvoice' })
      assert.equal(filed.invoice, 'approved')
      assert.deepEqual(demoAmounts(filed), { quote, total: quote, extra: 0 })
      assert.equal(filed.id, ticket.id)
      assert.equal(filed.selected, id)
      assert.equal(nextDemo(filed, { type: 'returnInvoice' }), filed)
    }
})

test('office inbox still flags pending invoices after resident closes a case', () => {
  const room = { status: 'closed', visit: { total: 100 } } as Ticket
  assert.equal(officeTask(room), 'invoice')
  room.invoice = { state: 'returned', at: 1, stage: 0, reported: 100, total: 142, by: 'manager' }
  assert.equal(officeTask(room), 'correction')
  for (const lang of langs) assert.ok(taskText(officeTask(room), lang))
  room.invoice.state = 'accepted'
  assert.equal(officeTask(room), undefined)
  room.status = 'assigned'
  room.appointment = { date: '2027-01-20', response: 'change' }
  assert.equal(officeTask(room), 'change')
})
