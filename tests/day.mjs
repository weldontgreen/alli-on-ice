import assert from 'node:assert/strict'
import {day} from '../storage.js'
for(const tz of ['Europe/Helsinki','America/New_York','Asia/Tokyo']){
  process.env.TZ=tz
  for(const [local,expected] of [
    ['2027-01-01T00:00','2026-12-31'],['2026-03-01T01:59','2026-02-28'],
    ['2026-03-01T02:00','2026-03-01'],['2026-03-08T03:01','2026-03-08'],
    ['2026-11-01T01:59','2026-10-31'],['2026-10-25T03:15','2026-10-25'],
    ['2026-03-29T02:01','2026-03-29']
  ])assert.equal(day(new Date(local)),expected)
}
