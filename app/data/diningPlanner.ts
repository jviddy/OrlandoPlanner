import { findPlace, normalisePlaceName, RESTAURANTS, HOTELS } from './places'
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
const THEME_PARK_IDS = new Set(['mk', 'ep', 'hs', 'ak', 'usf', 'ioa', 'eu'])
const WATER_PARK_IDS = new Set(['typhoon-lagoon', 'blizzard-beach', 'vb'])
const DISTRICT_IDS = new Set(['disney-springs', 'boardwalk', 'citywalk'])
const HOTEL_IDS = new Set(HOTELS.map(hotel => hotel.id))

/** Group real dining locations, retaining their stable IDs for the wishlist filter. */
export function restaurantLocationGroups(resort = '', catalogue: readonly Place[] = RESTAURANTS) {
  const groups = [
    { label: 'Theme parks', options: [] as { id: string; name: string }[] },
    { label: 'Water parks', options: [] as { id: string; name: string }[] },
    { label: 'Shopping & dining districts', options: [] as { id: string; name: string }[] },
    { label: 'Disney hotels', options: [] as { id: string; name: string }[] },
    { label: 'Universal hotels', options: [] as { id: string; name: string }[] },
    { label: 'Other locations', options: [] as { id: string; name: string }[] },
  ]
  const seen = new Set<string>()
  for (const place of catalogue) {
    if ((resort && place.resort !== resort) || seen.has(place.locationId)) continue
    seen.add(place.locationId)
    const id = place.locationId
    const group = THEME_PARK_IDS.has(id) ? 0 : WATER_PARK_IDS.has(id) ? 1 :
      DISTRICT_IDS.has(id) ? 2 : HOTEL_IDS.has(id) ? (place.resort === 'disney' ? 3 : 4) : 5
    groups[group]!.options.push({ id, name: place.location })
  }
  for (const group of groups) group.options.sort((a, b) => a.name.localeCompare(b.name))
  return groups.filter(group => group.options.length > 0)
}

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
