import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTripStore } from '~/stores/trip'
import { blank14DayTrip } from './fixtures/planningTrips'

describe('trip assignment history', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('swaps flexible plans while preserving fixed dates and undo',()=>{
    const store=useTripStore()
    store.$patch(blank14DayTrip())
    store.setDayActivities(0,'mk','ep')
    store.setDayActivities(1,'hs')
    store.setDayNote(0,'Fireworks')
    store.addItem(0,{title:'Lunch',state:'booked',kind:'dining',time:'12:00'})
    store.addItem(0,{title:'Ride',state:'idea',kind:'idea',time:'09:30'})
    const before=JSON.stringify(store.days)
    store.swapDays(0,1)
    expect(store.days[1]?.note).toBe('Fireworks')
    expect(store.days[1]?.secondParkId).toBe('ep')
    expect(store.days[0]?.items.map(x=>x.title)).toEqual(['Lunch'])
    expect(store.days[1]?.items.map(x=>x.title)).toEqual(['Ride'])
    store.undoLastChange()
    expect(JSON.stringify(store.days)).toBe(before)
  })
  it('counts shopping destinations as off-park days, without consuming ticket days', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.setDayActivities(0, 'mall-at-millenia')
    store.setDayActivities(1, 'mk', 'florida-mall')
    expect(store.offParkDays).toBe(2)
    expect(store.disneyDays).toBe(1)
    expect(store.universalDays).toBe(0)
  })

  it('counts mini golf as off-park even on resort grounds and preserves the park ticket count', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.setDayActivities(0, 'fantasia-gardens-mini-golf')
    store.setDayActivities(1, 'hollywood-drive-in-golf')
    store.setDayActivities(2, 'mk', 'winter-summerland-mini-golf')
    expect(store.disneyDays).toBe(1)
    expect(store.universalDays).toBe(0)
    expect(store.offParkDays).toBe(3)
  })

  it('removes a dining location warning when a meal is removed from the day', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.setDayActivities(0, 'travel')
    store.addItem(0, { id:'meal-to-remove', title:"Cosmic Ray's Starlight Café", time:'12:30', kind:'dining', state:'idea', anchor:'plan', parkId:'mk' })
    expect(store.wrongParkItems).toHaveLength(1)
    expect(store.alerts[0]?.title).toBe('Meal location to check')
    store.removeItem(0, 'meal-to-remove')
    expect(store.wrongParkItems).toHaveLength(0)
    expect(store.days[0]?.items).toHaveLength(0)
  })

  it('undoes an immediate day assignment by stable day identity', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    const dayId = store.days[2]!.id

    store.setDayActivities(2, 'magic-kingdom', 'epcot', 'hollywood-studios')
    expect(store.days[2]).toMatchObject({ parkId: 'magic-kingdom', secondParkId: 'epcot', thirdParkId: 'hollywood-studios' })
    expect(store.undo?.days[0]?.dayId).toBe(dayId)

    store.undoLastChange()
    expect(store.days[2]).toMatchObject({ parkId: null, secondParkId: null, thirdParkId: null })
    expect(store.undo).toBeNull()
  })

  it('does not create history for a no-op assignment', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.setDayActivities(0, null)
    expect(store.undo).toBeNull()
  })

  it('keeps the most recently chosen activities available to the editor', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())

    store.setDayActivities(0, 'epcot')
    store.setDayActivities(1, 'magic-kingdom', 'epcot')

    expect(store.recentActivityIds).toEqual(['magic-kingdom', 'epcot'])
  })

  it('copies a movable plan without moving date-fixed detail and supports undo', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.days[0]!.parkId = 'magic-kingdom'
    store.days[0]!.secondParkId = 'epcot'
    store.days[0]!.note = 'Take the early bus'
    store.days[0]!.items = [{
      id: 'booking-1',
      title: 'Breakfast booking',
      time: '08:00',
      kind: 'dining',
      state: 'booked',
      anchor: 'date',
      parkId: 'magic-kingdom',
    }, {
      id: 'idea-1',
      title: 'Watch the parade',
      time: '',
      kind: 'fixed',
      state: 'idea',
      anchor: 'plan',
      parkId: 'magic-kingdom',
    }]
    store.days[1]!.parkId = 'rest'
    store.days[1]!.note = 'Original note'
    store.days[1]!.items = [{
      id: 'booking-2',
      title: 'Hotel check-in',
      time: '15:00',
      kind: 'fixed',
      state: 'booked',
      anchor: 'date',
      parkId: null,
    }]

    store.copyDayPlan(0, 1)

    expect(store.days[1]).toMatchObject({ parkId: 'magic-kingdom', secondParkId: 'epcot' })
    expect(store.days[1]!.note).toBe('Take the early bus')
    expect(store.days[1]!.items.map((item) => item.title)).toEqual(['Hotel check-in', 'Watch the parade'])
    expect(store.days[1]!.items[1]!.id).not.toBe('idea-1')
    expect(store.undo?.label).toBe('Copied plan to day 2')

    store.undoLastChange()
    expect(store.days[1]).toMatchObject({ parkId: 'rest', secondParkId: null })
    expect(store.days[1]!.note).toBe('Original note')
    expect(store.days[1]!.items.map((item) => item.id)).toEqual(['booking-2'])
  })

  it('fills several selected days as one undoable change', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.days[0]!.parkId = 'epcot'
    store.days[0]!.note = 'Festival day'
    store.days[1]!.parkId = 'rest'
    store.days[2]!.parkId = 'pool'

    store.copyDayPlanToMany(0, [1, 2, 2, 0])

    expect(store.days[1]).toMatchObject({ parkId: 'epcot', note: 'Festival day' })
    expect(store.days[2]).toMatchObject({ parkId: 'epcot', note: 'Festival day' })
    expect(store.undo?.label).toBe('Filled 2 days')
    expect(store.undo?.days).toHaveLength(2)

    store.undoLastChange()
    expect(store.days[1]!.parkId).toBe('rest')
    expect(store.days[2]!.parkId).toBe('pool')
  })
})

describe('starting shape safety', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('fills only unset days by default', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.days[2]!.parkId = 'ak'

    store.applyTemplate('disney')

    expect(store.days[2]!.parkId).toBe('ak')
    expect(store.days[1]!.parkId).toBe('mk')
  })

  it('regenerates unlocked days while retaining notes, ideas and fixed bookings', () => {
    const store = useTripStore()
    store.$patch(blank14DayTrip())
    store.days[2]!.parkId = 'ak'
    store.days[2]!.note = 'Old plan'
    store.days[2]!.items = [
      { id: 'fixed', title: 'Dinner', time: '18:00', kind: 'dining', state: 'booked', anchor: 'date' },
      { id: 'idea', title: 'Old idea', time: '', kind: 'idea', state: 'idea', anchor: 'plan' },
    ]

    store.applyTemplate('disney', 'replace-movable')

    expect(store.days[2]!.parkId).toBe('ak')
    expect(store.days[2]!.note).toBe('Old plan')
    expect(store.days[2]!.items.map((item) => item.id)).toEqual(['fixed', 'idea'])
  })
})
