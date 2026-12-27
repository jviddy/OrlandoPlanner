import { describe, expect, it } from 'vitest'
import { creditSummary, emptyCredits } from '../app/data/diningCredits'
import { blank14DayTrip } from './fixtures/planningTrips'
import type { DiningPlanType } from '../app/types/trip'

describe('Disney dining plan credit tracking', () => {
  it('uses package nights and eligible guests for all three plans', () => {
    const rates: Record<DiningPlanType, number[]> = { 'quick-service': [16, 0, 8], 'table-service': [8, 8, 8], deluxe: [8, 16, 8] }
    for (const type of Object.keys(rates) as DiningPlanType[]) {
      expect(creditSummary({ type, nights: 4, guests: 2 }, []).map(row => row.total)).toEqual(rates[type])
    }
  })
  it('distinguishes allocated, redeemed and over-allocated credits', () => {
    const trip = blank14DayTrip()
    trip.days[0]!.items = [
      { id:'one', title:'Lunch', kind:'dining', state:'idea', time:'', anchor:'plan', diningCredits:{ ...emptyCredits(), quick:4 } },
      { id:'two', title:'Dinner', kind:'dining', state:'booked', time:'', anchor:'date', diningCredits:{ ...emptyCredits(), table:4, redeemed:true } },
    ]
    const [quick, table, snack] = creditSummary({ type:'table-service', nights:1, guests:2 }, trip.days)
    expect(quick).toMatchObject({ total:2, allocated:4, redeemed:0, unallocated:-2, remaining:2 })
    expect(table).toMatchObject({ total:2, allocated:4, redeemed:4, unallocated:-2, remaining:-2 })
    expect(snack).toMatchObject({ total:2, allocated:0, redeemed:0, remaining:2 })
  })
})
