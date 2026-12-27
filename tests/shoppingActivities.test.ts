import { describe, expect, it } from 'vitest'
import { PARKS, SHOPPING_PLACES, SHEET_GROUPS, resolvePark, RESORTS } from '~/data/parks'
import { initialActivityGroups, OTHER_ACTIVITY_GROUP } from '~/utils/activityGroups'

describe('shopping activities', () => {
  it('includes all nine shopping destinations exactly once in the catalogue and selector', () => {
    const shopping = SHEET_GROUPS.find(group => group.key === 'shopping')
    expect(shopping?.ids.length).toBe(9)
    expect(shopping?.defaultOpen).toBe(false)
    expect(new Set(PARKS.map(place => place.id)).size).toBe(PARKS.length)
    expect(shopping?.ids).toEqual(SHOPPING_PLACES.map(place => place.id))
    expect(SHOPPING_PLACES.every(place => Boolean(place.glyph) && resolvePark(place.id)?.resort === 'shopping')).toBe(true)
    expect(RESORTS.shopping.name).toBe('Shopping')
  })
  it('preserves the existing generic Shopping activity and groups selected destinations under Other activities', () => {
    expect(resolvePark('shop')?.resort).toBe('off')
    expect(initialActivityGroups({ disney: 5, universal: 0 }).has(OTHER_ACTIVITY_GROUP)).toBe(false)
    expect([...initialActivityGroups({ disney: 5, universal: 0 }, ['shopping'])]).toEqual(['disney', OTHER_ACTIVITY_GROUP, 'shopping'])
  })
})
