import {it,expect} from 'vitest'
import {forecast,historyMonths} from '../shared/parkForecast'
const today='2026-12-28',date='2027-10-08'
const days=['2025-10-03','2025-10-10','2026-10-02','2026-10-09','2026-10-16']
const history=days.flatMap(date=>[
 {date,type:'OPERATING',openingTime:date+'T09:00:00',closingTime:date+'T18:00:00'},
 {date,type:'TICKETED_EVENT',openingTime:date+'T19:00:00',description:'Special Ticketed Event'}
])
it('predicts recurring Friday parties and regular operating hours separately',()=>{
 const result=forecast('mk',date,today,history,[])
 expect(result?.hours).toBe('09:00–18:00')
 expect(result?.events[0]).toContain('Halloween')
 expect(forecast('mk',date,today,history.filter(r=>r.type==='OPERATING'),[])?.events).toEqual([])
})
it('never overwrites regular hours, closures or adds future training data',()=>{
 for(const type of ['CLOSED','OPERATING'])expect(forecast('mk',date,today,history,[{type}])).toBeNull()
 expect(forecast('mk',date,today,history.slice(0,2),[])).toBeNull()
 expect(forecast('mk',date,'2025-09-01',history,[])).toBeNull()
 expect(historyMonths('2027-03-28',today)).toContain('2025-04')
})
it('includes year-to-date schedules but excludes the target and future dates',()=>{
 const past={...history[0]!,date:'2026-01-02'}
 expect(historyMonths(date,today)).toContain('2026-01')
 const result=forecast('mk',date,today,[...history,past,{...past,date}],[])
 expect(result?.samples).toBe(6)
})
