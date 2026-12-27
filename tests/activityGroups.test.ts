import { describe, expect, it } from 'vitest'
import { initialActivityGroups, isOtherActivityGroup, OTHER_ACTIVITY_GROUP } from '../app/utils/activityGroups'

describe('activity selector initial groups', () => {
  it('opens only Disney for a Disney-only trip', () => {
    expect([...initialActivityGroups({ disney: 9, universal: 0 })]).toEqual(['disney'])
  })
  it('opens only Universal for a Universal-only trip', () => {
    expect([...initialActivityGroups({ disney: 0, universal: 5 })]).toEqual(['universal'])
  })
  it('opens both main resorts when both tickets or neither are specified', () => {
    expect([...initialActivityGroups({ disney: 7, universal: 3 })]).toEqual(['disney', 'universal'])
    expect([...initialActivityGroups({ disney: 0, universal: 0 })]).toEqual(['disney', 'universal'])
  })
  it('keeps rest and travel outside the other attractions section', () => {
    expect(['disney', 'universal', 'off'].map(group => isOtherActivityGroup(group as 'disney' | 'universal' | 'off'))).toEqual([false, false, false])
    expect(isOtherActivityGroup('seaworld')).toEqual(true)
    expect(isOtherActivityGroup('nature')).toEqual(true)
  })
  it('reveals selected activities even from collapsed groups', () => {
    expect([...initialActivityGroups({ disney: 7, universal: 0 }, ['universal', 'off', 'seaworld'])]).toEqual(['disney', 'universal', 'off', OTHER_ACTIVITY_GROUP, 'seaworld'])
  })
})
