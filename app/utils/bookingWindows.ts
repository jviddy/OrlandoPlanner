import { findPlace } from '../data/places'
import type { Day, DayItem, Stay } from '../types/trip'

export function shiftDate(date: string, days: number): string {
  const value = new Date(date + 'T00:00:00Z')
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function disneyDiningOpening(date: string, hotels: readonly Stay[], start: string, end: string) {
  let opening = shiftDate(date, -60)
  let reason = '60 days before dining'
  for (const stay of hotels) {
    const hotel = findPlace('hotel', stay.name)
    if (hotel?.resort !== 'disney' || hotel.category.toLowerCase().includes('partner')) continue
    const arrival = stay.startDate || start
    const departure = stay.endDate || end
    if (!arrival || !departure || date < arrival || date > departure || date > shiftDate(arrival, 10)) continue
    const candidate = shiftDate(arrival, -60)
    if (candidate <= opening) { opening = candidate; reason = 'Disney Resort hotel booking window' }
  }
  return { date: opening, reason }
}

export function bookingOpening(item: DayItem, date: string, hotels: readonly Stay[], start: string, end: string) {
  if (item.kind !== 'dining' || item.state === 'booked') return null
  const place = findPlace('restaurant', item.title)
  if (place?.resort !== 'disney' || (place.category !== 'Table service' && !place.name.toLowerCase().includes('cantina'))) return null
  return { ...disneyDiningOpening(date, hotels, start, end), url: place.url }
}

export function bookingActions(days: readonly Day[], hotels: readonly Stay[], start: string, end: string) {
  return days.flatMap(day => day.items.filter(item => item.state !== 'booked').flatMap(item => {
    const opening = bookingOpening(item, day.date, hotels, start, end)
    return [
      ...(opening ? [{ title: item.title, date: opening.date, kind: 'opens' as const, id: item.id + '-opens' }] : []),
      ...(item.deadline ? [{ title: item.title, date: item.deadline, kind: 'due' as const, id: item.id + '-due' }] : []),
    ]
  })).sort((a,b) => a.date.localeCompare(b.date))
}

/** Disney releases select reservations around 6am Orlando time. Convert DST using IANA time zones. */
export function diningOpeningInstant(date: string): Date {
  const noon = new Date(date + 'T12:00:00Z')
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone:'America/New_York', hour:'2-digit', hourCycle:'h23' }).format(noon))
  return new Date(noon.getTime() + (6-hour)*3600000)
}
