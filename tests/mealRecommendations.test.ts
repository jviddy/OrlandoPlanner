import { describe, expect, it } from 'vitest'
import { recommendMeals, periodFromTime, MEAL_TIMES } from '../app/data/mealRecommendations'
import type { MealPreferences } from '../app/data/mealRecommendations'

const defaults: MealPreferences = { period: 'lunch', style: 'any', budget: 'any', nearbyOnly: true }
describe('meal suggestions', () => {
  it('ranks the planned park before nearby hotels', () => {
    const results = recommendMeals(defaults, ['mk', 'ep'])
    expect(results[0]?.place.locationId).toBe('mk')
    expect(results.some(s => s.place.locationId === 'ep')).toBe(true)
    expect(results.every(s => s.place.resort === 'disney')).toBe(true)
  })
  it('prioritises the current hotel on an off-park day', () => {
    const results = recommendMeals({ ...defaults, period: 'breakfast' }, ['rest'], ["Disney's Pop Century Resort"])
    expect(results[0]?.place.locationId).toBe('pop-century')
  })
  it('prioritises the planned resort even with broad search', () => {
    const rows = recommendMeals({ ...defaults, nearbyOnly: false }, ['mk'])
    const firstOther = rows.findIndex(row => row.place.resort === 'universal')
    expect(firstOther).toBeGreaterThan(0)
    expect(rows.slice(firstOther).every(row => row.place.resort === 'universal')).toBe(true)
    const travel = recommendMeals(defaults, ['travel'], ['Carribean Beach resort'])
    expect(travel.length).toBeGreaterThan(0)
    expect(travel.every(row => row.place.resort === 'disney')).toBe(true)
    const fallback = recommendMeals(defaults, ['travel'], [], [], { disney: 9, universal: 0 })
    expect(fallback.length).toBeGreaterThan(0)
    expect(fallback.every(row => row.place.resort === 'disney')).toBe(true)
  })
  it('filters quick service and indicative price tiers', () => {
    const results = recommendMeals({ ...defaults, style: 'quick', budget: 'value' }, ['ak'])
    expect(results.length).toBeGreaterThan(0)
    expect(results.every(s => s.place.category === 'Quick service' && s.place.priceBand === 1)).toBe(true)
  })
  it('only recommends character dining for relevant meal periods', () => {
    const breakfast = recommendMeals({ ...defaults, period: 'breakfast', style: 'character' }, ['mk'])
    const dinner = recommendMeals({ ...defaults, period: 'dinner', style: 'character' }, ['mk'])
    expect(breakfast.some(s => s.place.name === "'Ohana")).toBe(true)
    expect(dinner.some(s => s.place.name === "'Ohana")).toBe(false)
    expect(dinner.every(s => s.character)).toBe(true)
  })
  it('does not silently broaden the selected area when nothing matches', () => {
    expect(recommendMeals({ ...defaults, style: 'character' }, ['eu'])).toEqual([])
    expect(recommendMeals({ ...defaults, style: 'character', nearbyOnly: false }, ['eu']).length).toBeGreaterThan(0)
  })
  it('suggests Universal breakfast and snacks from the catalogue', () => {
    expect(recommendMeals({ ...defaults, period: 'breakfast' }, ['usf']).some(s => s.place.name === 'Leaky Cauldron')).toBe(true)
    expect(recommendMeals({ ...defaults, period: 'snack' }, ['citywalk']).some(s => s.place.name === 'Voodoo Doughnut')).toBe(true)
  })
  it('keeps the suggested times in their respective meal periods', () => {
    for (const [period, time] of Object.entries(MEAL_TIMES)) expect(periodFromTime(time)).toBe(period)
  })
})
