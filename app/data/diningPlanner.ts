import { findPlace, normalisePlaceName, RESTAURANTS } from './places'
import type { Place } from './places'
import type { Day, DayItem, RestaurantPreference, RestaurantPriority } from '../types/trip'

export type BookingStatus = 'booked' | 'book' | 'walk-in' | 'check'
export function mealBookingStatus(item: DayItem, place = findPlace('restaurant', item.title)): BookingStatus {
  if (item.state === 'booked') return 'booked'
  if (!place) return 'check'
  if (place.category === 'Table service' || normalisePlaceName(place.name) === 'ogas cantina') return 'book'
  if (place.category === 'Quick service') return 'walk-in'
  return 'check'
}
export function plannedMeals(days: readonly Day[]) {
  return days.flatMap(day => day.items.filter(item => item.kind === 'dining').map(item => {
    const place = findPlace('restaurant', item.title)
    return { day, item, place, status: mealBookingStatus(item, place) }
  })).sort((a, b) => a.day.date.localeCompare(b.day.date) ||
    (a.item.time || '99:99').localeCompare(b.item.time || '99:99'))
}
export const PRIORITY_LABELS: Record<RestaurantPriority, string> = { must: 'Must visit', want: 'Would like to visit', maybe: 'Maybe', saved: 'Saved · no priority' }
const PRIORITY_RANK: Record<RestaurantPriority, number> = { must: 0, want: 1, maybe: 2, saved: 3 }
export type RestaurantSort = 'priority' | 'name' | 'category' | 'location' | 'cost'
export interface RestaurantFilters { query: string; category: string; resort: string; location: string; price: string; selectedOnly: boolean; sort: RestaurantSort }
export function restaurantWishlist(preferences: readonly RestaurantPreference[], filters: RestaurantFilters, catalogue: Place[] = RESTAURANTS) {
  const selected = new Map(preferences.map(p => [p.placeId, p.priority]))
  const terms = normalisePlaceName(filters.query).split(' ').filter(Boolean)
  return catalogue.map(place => ({ place, priority: selected.get(place.id) }))
    .filter(({ place, priority }) => (!filters.selectedOnly || priority) &&
      (!filters.category || place.category === filters.category) &&
      (!filters.resort || place.resort === filters.resort) &&
      (!filters.location || place.locationId === filters.location) &&
      (!filters.price || String(place.priceBand) === filters.price) &&
      terms.every(term => normalisePlaceName([place.name, place.location, ...(place.aliases ?? [])].join(' ')).includes(term)))
    .sort((a, b) => {
      const compare = filters.sort === 'priority' ? (a.priority ? PRIORITY_RANK[a.priority] : 4) - (b.priority ? PRIORITY_RANK[b.priority] : 4)
        : filters.sort === 'category' ? a.place.category.localeCompare(b.place.category)
        : filters.sort === 'location' ? a.place.location.localeCompare(b.place.location)
        : filters.sort === 'cost' ? (a.place.priceBand ?? 9) - (b.place.priceBand ?? 9) : 0
      return compare || a.place.name.localeCompare(b.place.name)
    })
}
