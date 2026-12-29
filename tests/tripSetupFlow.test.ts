import { expect, it } from 'vitest'
import { suggestParks } from '~/utils/setupRecommendation'
import { commitSetupToTrip } from '~/utils/setupCommit'
import type { SetupDraft } from '~/stores/setup'

const dates = Array.from({ length: 8 }, (_, i) => '2027-05-0' + (i + 1))
const setup = {
  name: 'May trip', startDate: dates[0], endDate: dates[7], mode: 'self', templateId: 'blank',
  party: 'mixed', pace: 'balanced', heatTolerance: 'medium', thrillLevel: 'mixed',
  ticketDays: { disney: 0, universal: 0 }, priorities: [], mustDoParks: [], accessibility: '',
  hotels: [], flights: [], bookings: [], diningPlan: { type: 'quick-service', nights: 5, guests: 3 },
} as SetupDraft

it('keeps the manual plan blank and copies the dining package', () => {
  const store = {
    days: dates.map(date => ({ date, id: date, parkId: null })),
    $patch(apply: () => void) { apply() },
    resetTrip() {}, updateFields() {}, applyTemplate(id: string) { expect(id).toBe('blank') },
  } as unknown as Parameters<typeof commitSetupToTrip>[0]
  expect(commitSetupToTrip(store, setup)).toBe(dates[0])
  expect(store.diningPlan).toEqual(setup.diningPlan)
  expect(store.diningPlan).not.toBe(setup.diningPlan)
  expect(store.days.every(day => !day.parkId)).toBe(true)
})

it('uses pace and party to space out park visits', () => {
  const rests = (patch: Partial<SetupDraft>) => suggestParks({ ...setup, ...patch }, dates).filter(id => id === 'rest').length
  expect(rests({ pace: 'full' })).toBeLessThan(rests({}))
  expect(rests({ party: 'young-family' })).toBeGreaterThan(rests({}))
})

it('reserves passes for bookings and places must-do parks first', () => {
  const plan = suggestParks({
    ...setup, mustDoParks: ['eu'], ticketDays: { disney: 1, universal: 1 },
    bookings: [{ id: 'a', kind: 'dining', title: 'Lunch', time: '12:00', date: dates[5]!, parkId: 'ep' }],
  }, dates)
  expect(plan).toEqual(['travel', 'eu', 'rest', 'rest', 'rest', 'ep', 'rest', 'travel'])
})
