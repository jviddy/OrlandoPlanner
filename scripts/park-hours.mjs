// Refresh the offline fallback. A feed outage must not prevent deployment.
import { readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const resorts = [
  "e957da41-3552-4cf6-b636-5babc5cbc4e5",
  "89db5d43-c434-4097-b71f-f6869f495a22",
  "643e837e-b244-4663-8d3a-148c26ecba9c",
  "7a4adf8d-8c3f-4300-b277-19707e4f8e12",
  "4a2cc72e-04ef-4108-ab63-6d8416263efd"
]
const ids = JSON.parse(readFileSync('shared/parkIds.json', 'utf8'))
const snapshot = {}
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const [year,month] = today.split('-').map(Number)
const jobs = []
for (const resort of resorts) {
  for (let m = 0; m <= 14; m++) jobs.push([resort, new Date(Date.UTC(year,month-1+m,1)).toISOString().slice(0,7)])
}
let failures = 0
async function refresh([resort, month]) {
  try {
    const r = await fetch('https://api.themeparks.wiki/v1/entity/'+resort+'/schedule/'+month.replace('-', '/'), {
      signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'OrlandoPlanner/1.0 (https://github.com/jviddy/OrlandoPlanner)' }
    })
    if (!r.ok) throw Error(String(r.status))
    const data = await r.json()
    for (const block of data.parks ?? []) {
      const park = Object.keys(ids).find(k => ids[k] === block.id)
      if (!park) continue
      for (const {date,type,openingTime,closingTime,description} of block.schedule ?? []) {
        if (!date?.startsWith(month+'-')) continue
        ;(snapshot[park+'-'+date] ??= []).push({type,openingTime,closingTime,description})
      }
    }
  } catch { failures++ }
}
const requests = []
for (const job of jobs) {
  if (failures >= 8 && !Object.keys(snapshot).length) break
  requests.push(refresh(job))
  await delay(300)
}
await Promise.all(requests)
for (const park of Object.keys(ids)) {
  const dates = Object.keys(snapshot).filter(k=>k.startsWith(park+'-') && snapshot[k].some(e=>e.type==='OPERATING')).sort()
  console.log('Park hours',park,dates.length,dates.at(-1) ?? 'no snapshot')
}
console.log('Schedule requests failed:',failures)
if (Object.keys(snapshot).length) writeFileSync('server/data/parkSnapshot.json',JSON.stringify({asOf:today,snapshot}))
