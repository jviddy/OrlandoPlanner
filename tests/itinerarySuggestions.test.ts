import { describe, expect, it } from 'vitest'
import { TEMPLATES, templatePlan } from '../app/data/templates'
import { suggestParks } from '../app/utils/setupRecommendation'

describe('ticket-aware itinerary suggestions', () => {
  it('includes both resorts in a short two-resort holiday without exceeding tickets', () => {
    const plan = templatePlan(TEMPLATES[2]!.pattern, 7, undefined, {disney:2,universal:2})
    expect(plan.filter(p=>['mk','ep','hs','ak'].includes(p||''))).toHaveLength(2)
    expect(plan.filter(p=>['usf','ioa','eu'].includes(p||''))).toHaveLength(2)
    expect(plan[0]).toBe('travel')
    expect(plan.at(-1)).toBe('travel')
  })
  it('reserves ticket entitlement for fixed days before suggesting others', () => {
    const plan = templatePlan(TEMPLATES[2]!.pattern, 7, undefined, {disney:1,universal:1}, [[],[],[],[],['mk'],['ioa'],[]])
    expect(plan[4]).toBe('mk')
    expect(plan[5]).toBe('ioa')
    expect(plan.filter(p=>['mk','ep','hs','ak','usf','ioa','eu'].includes(p||''))).toHaveLength(2)
  })
  it('uses day-specific scores and protects must-do parks', () => {
    const input = {pace:'full',party:'adults',heatTolerance:'medium',thrillLevel:'mixed',priorities:['Disney parks'],mustDoParks:[],ticketDays:{disney:2,universal:0},bookings:[]} as const
    const plan = suggestParks({...input,priorities:[...input.priorities],mustDoParks:[],bookings:[]}, ['a','b','c','d'], (park,date)=>park==='ep'&&date==='b'?25:0)
    expect(plan[1]).toBe('ep')
  })
})
