import {forecast,historyMonths} from '../../shared/parkForecast'
import ids from '../../shared/parkIds.json'
import fallback from '../data/parkSnapshot.json'

interface Entry { date?: string; type: string; openingTime?: string; closingTime?: string; description?: string }
const backup = fallback as { asOf?: string; snapshot?: Record<string,Entry[]> }
const monthFor = defineCachedFunction(async (id: string, month: string) => {
  const result = await $fetch<{schedule: Entry[]}>('https://api.themeparks.wiki/v1/entity/'+id+'/schedule/'+month.replace('-', '/'), {
    timeout: 5000, retry: 0, headers: { 'User-Agent': 'OrlandoPlanner/1.0 (https://github.com/jviddy/OrlandoPlanner)' }
  })
  if (!Array.isArray(result.schedule)) throw new Error('Missing calendar')
  return result.schedule
}, { name:'parkMonth', maxAge: 3600, swr:false })

export default defineEventHandler(async event => {
  const { park, date } = getQuery(event)
  if (typeof park !== 'string' || !Object.hasOwn(ids,park) || typeof date !== 'string' ||
    !/^202[6-9]-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)) throw createError({statusCode:400})
  const id = ids[park as keyof typeof ids]
  const feed = await monthFor(id,date.slice(0,7)).catch(()=>null)
  const entries = feed?.filter(row=>row.date===date) ?? backup.snapshot?.[park+'-'+date] ?? []
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
  let estimate=null
  if(date>=today && Date.parse(date)<=Date.parse(today)+400*86400000 && !entries.some(e=>e.type==='CLOSED')){
    const complete=entries.some(e=>e.type==='OPERATING')
    const months=complete ? [] : historyMonths(date,today)
    const past:Entry[]=[]
    for(let i=0;i<months.length;i+=4){
      const batch=await Promise.all(months.slice(i,i+4).map(month=>month===date.slice(0,7) ? feed ?? [] : monthFor(id,month).catch(()=>[])))
      past.push(...batch.flat())
    }
    estimate=forecast(park,date,today,past,entries)
  }
  const lines = entries.map(row=>{
    const start = row.openingTime?.match(/T(\d\d:\d\d)/)?.[1]
    const end = row.closingTime?.match(/T(\d\d:\d\d)/)?.[1]
    if (row.type==='CLOSED') return 'Closed'
    const label = row.type==='OPERATING' ? 'Park hours' : row.description || (row.type==='TICKETED_EVENT' ? 'Ticketed event' : 'Extra hours')
    return start && end ? label+' · '+start+'–'+end : row.description || ''
  }).filter(Boolean)
  return { lines, estimate, regular: entries.some(e=>e.type==='CLOSED'||(e.type==='OPERATING' && e.openingTime && e.closingTime)),
    offline: !feed, asOf: !feed && entries.length ? backup.asOf : undefined }
})
