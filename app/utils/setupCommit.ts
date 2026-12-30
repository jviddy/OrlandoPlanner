import type { useTripStore } from '~/stores/trip'
import type { SetupDraft } from '~/stores/setup'
import { recommendSetup, suggestParks, type ParkScore } from '~/utils/setupRecommendation'

export function commitSetupToTrip(store: ReturnType<typeof useTripStore>, setup: SetupDraft, score?: ParkScore): string | null {
  const mode = setup.mode
  if (!mode || !setup.startDate || !setup.endDate || setup.endDate < setup.startDate) return null
  store.resetTrip()
  // $reset pauses normal Pinia subscriptions until the next tick. Publish
  // the completed trip as one patch so storage sees it before a reload.
  store.$patch(() => {
    const recommendation = recommendSetup(setup)
    const templateId = mode === 'guided' ? recommendation.templateId : setup.templateId
    store.updateFields({
      name: setup.name, startDate: setup.startDate, endDate: setup.endDate, weekStart: setup.weekStart,
      hotels: setup.hotels.map((hotel) => ({ ...hotel })), ticketDays: { ...setup.ticketDays },
      parkHopper: setup.parkHopper, flights: setup.flights.map((flight) => ({ ...flight })), carHire: setup.carHire,
      setupMode: mode,
      seedStrategy: mode === 'guided' ? 'generated' : templateId === 'blank' ? 'blank' : 'template',
    })
    store.diningPlan = setup.diningPlan ? { ...setup.diningPlan } : null
    store.applyTemplate(templateId)
    if (mode === 'guided') {
      const parks = suggestParks(setup, store.days.map(day => day.date), score)
      store.days.forEach((day, i) => { day.parkId = parks[i] ?? null })
    }
    for (const booking of setup.bookings) {
      const index = store.days.findIndex((day) => day.date === booking.date)
      if (index < 0 || !booking.title.trim()) continue
      store.addItem(index, { title: booking.title.trim(), time: booking.time, kind: booking.kind, state: 'booked', anchor: 'date', parkId: booking.parkId || null })
    }
  })
  return (store.days.find((day) => !day.parkId) ?? store.days[0])?.id ?? null
}
