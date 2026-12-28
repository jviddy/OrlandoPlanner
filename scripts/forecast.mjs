// Node 22.13+ with --experimental-strip-types. No dependencies or credentials.
import {readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {forecast,historyMonths} from '../shared/parkForecast.ts'
const ids=JSON.parse(readFileSync('shared/parkIds.json','utf8'))
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const dates=Array.from({length:401},(_,i)=>new Date(Date.parse(today)+86400000*i).toISOString().slice(0,10))
const parks=process.argv.slice(2)
const output={asOf:today,parks:{}}
for(const park of parks.length?parks:Object.keys(ids)){
  if(!Object.hasOwn(ids,park))throw Error('Unknown park '+park)
  const months=new Set(dates.flatMap(date=>[date.slice(0,7),...historyMonths(date,today)]))
  const rows=new Map()
  for(const month of months){
    await delay(320)
    const url='https://api.themeparks.wiki/v1/entity/'+ids[park]+'/schedule/'+month.replace('-','/')
    for(let attempt=0;attempt<3;attempt++){
      try{
        const response=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'User-Agent':'OrlandoPlanner/1.0 (https://github.com/jviddy/OrlandoPlanner)'}})
        if(!response.ok)throw Error(park+' '+month+' HTTP '+response.status)
        const {schedule}=await response.json()
        if(!Array.isArray(schedule))throw Error('Invalid schedule')
        rows.set(month,schedule)
        break
      }catch(e){
        if(attempt===2)throw e
        await delay(3000*(attempt+1))
      }
    }
  }
  const calendar=output.parks[park]={}
  for(const date of dates){
    const published=rows.get(date.slice(0,7)).filter(r=>r.date===date)
    const history=historyMonths(date,today).flatMap(month=>rows.get(month))
    const estimate=forecast(park,date,today,history,published)
    calendar[date]={published,estimate}
  }
  console.log(park,Object.values(calendar).filter(d=>d.estimate?.hours).length,'estimated days')
}
writeFileSync('park-forecast.json',JSON.stringify(output))
