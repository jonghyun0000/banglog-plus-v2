import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lookupUs, nearbyUs, resolveLocation, type Index } from '../src/geo'
import { usCosts } from '../src/usCosts'
import { langs } from '../src/locale'
import { validRegion } from '../src/places'
const us: Index = JSON.parse(readFileSync('public/us-areas-v1.json', 'utf8'))
test('locations are matched locally and uncertain state boundaries stay unset', async () => {
  assert.equal(nearbyUs(37.3382, -121.8863, us), 'San Jose, CA')
  assert.equal(nearbyUs(40.7128, -74.006, us), 'New York, NY')
  assert.equal(nearbyUs(37.77, -122.42, us, 40000), '')
  assert.equal(nearbyUs(0, 0, us), '')
  assert.equal(lookupUs('95113', us)?.region, 'San Jose, CA')
  assert.equal(lookupUs('Palo Alto, CA', us)?.santaClara, true)
  assert.equal(lookupUs('san josé ca', us)?.santaClara, true)
  assert.equal(lookupUs('New York, NY', us)?.santaClara, false)
  assert.equal(lookupUs('Springfield', us), undefined)
  assert.equal(lookupUs('95113 123 Main Street', us), undefined)
  assert.equal(lookupUs('CA', us)?.metro, false)
  await assert.rejects(resolveLocation({ latitude: 45, longitude: -90, accuracy: 90000 }))
  const kr = JSON.parse(readFileSync('public/kr-areas-v1.json', 'utf8'))
  for (const [area] of kr) assert.ok(validRegion(area), area)
})
test('USD prices keep scope, published provider rates, regional adjustments and emergency exclusions separate', () => {
  const sj = lookupUs('95113', us),
    ny = lookupUs('10001', us)
  for (const lang of langs) {
    const leak = usCosts('wallpaper', 1, lang, sj)
    assert.equal(leak[0].price, '$200–$650')
    assert.equal(leak[1].price, '$345')
    assert.equal(leak[1].url, 'https://www.otp-inc.com/pricing')
    assert.equal(usCosts('drain', 0, lang, sj)[1].price, '$335')
    assert.equal(usCosts('drain', 1, lang, sj)[1].price, '$445')
    assert.equal(usCosts('leak', 0, lang, ny).length, 1)
    assert.ok(usCosts('leak', 0, lang, ny)[0].index)
    assert.equal(usCosts('leak', 0, lang)[0].price, '$100–$500')
    assert.equal(usCosts('wallpaper', 0, lang, sj)[0].label.includes('ft²'), true)
    assert.deepEqual(usCosts('drain', 2, lang, sj), [])
    assert.deepEqual(usCosts('unknown', 0, lang, sj), [])
  }
})
