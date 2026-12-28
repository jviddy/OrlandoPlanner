import { describe, expect, it } from 'vitest'
import { snapshotTrip } from '~/repositories/tripRepository'
import { parsePersistedTripPayload, TripPayloadError } from '~/utils/tripPayload'
import { blank14DayTrip } from './fixtures/planningTrips'

describe('persisted trip payload', () => {
  it('accepts and returns the exact repository snapshot', () => {
    const snapshot = snapshotTrip(blank14DayTrip())
    expect(parsePersistedTripPayload(snapshot)).toEqual(snapshot)
  })

  it('preserves idea item kinds', () => {
    const trip = blank14DayTrip()
    trip.days[0]!.items.push({ id: 'fixture-idea', title: 'Maybe', time: '', kind: 'idea', state: 'idea', anchor: 'plan', parkId: null })
    const snapshot = snapshotTrip(trip)
    expect(parsePersistedTripPayload(snapshot).days[0]!.items[0]!.kind).toBe('idea')
  })

  it('preserves wishlist preferences and accepts older payloads without them', () => {
    const snapshot = snapshotTrip(blank14DayTrip())
    snapshot.restaurantPreferences = [{placeId:'dining-mk-example',priority:'must'}, {placeId:'dining-ep-example',priority:'saved'}]
    expect(parsePersistedTripPayload(snapshot).restaurantPreferences).toEqual(snapshot.restaurantPreferences)
    const {restaurantPreferences, ...legacy} = snapshot
    expect(parsePersistedTripPayload(legacy).restaurantPreferences).toEqual([])
    expect(() => parsePersistedTripPayload({...snapshot,restaurantPreferences:[{placeId:'example',priority:'bad'}]})).toThrow(/unsupported/)
    expect(() => parsePersistedTripPayload({...snapshot,restaurantPreferences:[...restaurantPreferences,...restaurantPreferences]})).toThrow(/unique/)
  })

  it('round trips dining plan and per-meal credits, without changing older trips', () => {
    const trip = blank14DayTrip()
    trip.diningPlan = { type: 'deluxe', nights: 7, guests: 4 }
    trip.days[0]!.items.push({ id:'meal-ddp', title:'Breakfast', kind:'dining', time:'08:00', state:'idea', anchor:'plan', parkId:null, diningCredits:{ quick:4, table:0, snack:0, redeemed:false } })
    const snapshot = snapshotTrip(trip)
    expect(parsePersistedTripPayload(snapshot).diningPlan).toEqual(trip.diningPlan)
    expect(parsePersistedTripPayload(snapshot).days[0]!.items[0]!.diningCredits).toEqual(trip.days[0]!.items[0]!.diningCredits)
    const { diningPlan, ...legacy } = snapshot
    expect(parsePersistedTripPayload(legacy).diningPlan).toBeNull()
    expect(() => parsePersistedTripPayload({ ...snapshot, diningPlan: { ...diningPlan, nights: -1 } })).toThrow(/nights/)
    const malformed = structuredClone(snapshot)
    malformed.days[0]!.items[0]!.diningCredits!.quick = -1
    expect(() => parsePersistedTripPayload(malformed)).toThrow(/invalid credit/)
  })

  it('persists wishlist choices, durations and booking details',()=>{
    const trip=blank14DayTrip()
    trip.wishes=[{title:'Ride',location:'mk',priority:'must'}]
    trip.days[0]!.items.push({id:'ref-test',kind:'fixed',state:'booked',anchor:'date',parkId:null,time:'10:00',duration:60,reference:'ABC',deadline:'2027-01-01',title:'Tour'})
    const parsed=parsePersistedTripPayload(snapshotTrip(trip))
    expect(parsed.wishes).toEqual(trip.wishes)
    expect(parsed.days[0]?.items).toEqual(trip.days[0]?.items)
  })
  it('rejects transient and unknown fields', () => {
    const snapshot = snapshotTrip(blank14DayTrip()) as Record<string, unknown>
    expect(() => parsePersistedTripPayload({ ...snapshot, selectedDay: 2 })).toThrow(TripPayloadError)
    expect(() => parsePersistedTripPayload({ ...snapshot, internalDebug: true })).toThrow(TripPayloadError)
  })

  it('rejects duplicate IDs and malformed nested values', () => {
    const snapshot = snapshotTrip(blank14DayTrip())
    const duplicate = structuredClone(snapshot)
    duplicate.days[1]!.id = duplicate.days[0]!.id
    expect(() => parsePersistedTripPayload(duplicate)).toThrow(/unique/)

    const badTime = structuredClone(snapshot)
    badTime.days[0]!.items.push({ id: 'bad-time', title: 'Bad', time: '25:61', kind: 'fixed', state: 'booked', anchor: 'date', parkId: null })
    expect(() => parsePersistedTripPayload(badTime)).toThrow(/HH:MM/)

    const badDate = structuredClone(snapshot)
    badDate.days[0]!.date = '2027-02-31'
    expect(() => parsePersistedTripPayload(badDate)).toThrow(/ISO date/)
  })
})
