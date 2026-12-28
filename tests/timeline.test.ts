import { expect,it } from 'vitest'
import { timeline } from '../app/utils/timeline'
import type { DayItem } from '../app/types/trip'
it('orders events and checks travel gaps, leaving flexible events untimed',()=>{
 const event:DayItem={id:'a',time:'10:00',duration:60,kind:'idea',title:'Visit',parkId:'mk',anchor:'plan',state:'idea'}
 const rows=timeline([{...event,id:'b',time:'11:01',parkId:'ep'},event,{...event,id:'c',time:''}])
 expect(rows.map(r=>r.item.id)).toEqual(['a','b','c'])
 expect(rows[1]?.route?.min).toBeGreaterThan(1)
 expect(rows[1]?.tight).toBe(true)
 expect(rows[2]?.route).toBeNull()
})