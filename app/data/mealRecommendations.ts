import { RESTAURANTS, findPlace, normalisePlaceName, preferredDiningResorts } from './places'
import type { Place } from './places'
import type { RestaurantPreference, TicketDays } from '../types/trip'

export type MealPeriod = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type MealStyle = 'any' | 'quick' | 'table' | 'character' | 'lounge'
export type MealBudget = 'any' | 'value' | 'mid' | 'special'
export interface MealPreferences {
  period: MealPeriod
  style: MealStyle
  budget: MealBudget
  nearbyOnly: boolean
}
export interface MealSuggestion {
  place: Place
  reason: string
  character: boolean
}

export const MEAL_TIMES: Record<MealPeriod, string> = {
  breakfast: '08:00', lunch: '12:30', dinner: '18:00', snack: '15:00',
}
export function periodFromTime(time: string): MealPeriod {
  if (!time) return 'lunch'
  const hour = Number(time.split(':')[0])
  return hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 17 ? 'snack' : 'dinner'
}
const keys = (names: string[]) => new Set(names.map(normalisePlaceName))
const allDayCharacters = keys([
  "Cinderella's Royal Table", 'The Crystal Palace', 'Garden Grill Restaurant',
  'Akershus Royal Banquet Hall', 'Hollywood & Vine', 'Tusker House Restaurant',
])
const breakfastCharacters = keys([
  "'Ohana", "Topolino's Terrace - Flavors of the Riviera", 'Cape May Cafe',
  "Chef Mickey's", '1900 Park Fare',
])
const dinnerCharacters = keys(["Chef Mickey's", '1900 Park Fare', 'Story Book Dining at Artist Point'])
const breakfastPlaces = keys([
  'Sleepy Hollow', 'Gaston’s Tavern', 'Les Halles Boulangerie-Patisserie', 'Ronto Roasters',
  "Woody's Lunch Box", 'Pongu Pongu', 'Steakhouse 71', 'Contempo Café',
  'Kona Cafe', "Capt. Cook's", 'Grand Floridian Cafe', 'Gasparilla Island Grill',
  'Primo Piatto', 'Boma - Flavors of Africa', 'The Mara', 'Beach Club Marketplace',
  'Ale & Compass Restaurant', 'Whispering Canyon Cafe', 'Roaring Fork',
  'Centertown Market', 'Riverside Mill Food Court', 'Sassagoula Floatworks and Food Factory',
  'Everything POP Shopping & Dining', 'Landscape of Flavors', 'World Premiere Food Court',
  'Intermission Food Court', 'End Zone Food Court', "Olivia's Cafe", "The Artist's Palette",
  'Trattoria al Forno', 'Leaky Cauldron', 'Today Cafe', 'Three Broomsticks',
  'Bayliner Diner', 'Urban Pantry', 'Cosmos Cafe and Market', 'Omega Cafe and Market',
  'Beach Break Cafe', 'Pier 8 Market', 'Amatista Cookhouse', 'Islands Dining Room',
  'Trattoria del Porto', 'The Kitchen', 'Flora Taverna',
])
const snackPlaces = keys([
  'Aloha Isle', 'Sleepy Hollow', 'Gaston’s Tavern', 'The Lunching Pad',
  'Les Halles Boulangerie-Patisserie', 'Mr. Kamal\'s', 'Pongu Pongu',
  'Salt & Straw', "Gideon's Bakehouse", 'BoardWalk Ice Cream', 'Voodoo Doughnut',
  'De Lacey\'s Cottage', 'Green Eggs and Ham Cafe',
])
const snackOnly = keys([
  'Aloha Isle', 'Gaston’s Tavern', 'Salt & Straw', "Gideon's Bakehouse",
  'BoardWalk Ice Cream', 'Voodoo Doughnut', "De Lacey's Cottage", 'Pongu Pongu',
])
const noLunch = keys([
  "'Ohana", "Chef Mickey's", '1900 Park Fare', "Topolino's Terrace - Flavors of the Riviera",
  'Cape May Cafe', 'California Grill', 'Story Book Dining at Artist Point',
  'Jiko - The Cooking Place', 'Victoria & Albert\'s', 'Yachtsman Steakhouse',
  "Sebastian's Bistro",
])
function hasCharacters(name: string, period: MealPeriod) {
  return period !== 'snack' && (allDayCharacters.has(name) ||
    (period === 'breakfast' && breakfastCharacters.has(name)) ||
    (period === 'dinner' && dinnerCharacters.has(name)))
}

/** Catalogue-only suggestions, not opening hours or reservation availability.
 * Breakfast/snack/character tags are intentionally conservative starter coverage.
 */
export function recommendMeals(
  preferences: MealPreferences,
  parkIds: readonly (string | null | undefined)[] = [],
  stayNames: readonly string[] = [],
  preferencesList: readonly RestaurantPreference[] = [],
  ticketDays?: TicketDays,
): MealSuggestion[] {
  const parks = parkIds.filter((id): id is string => Boolean(id))
  const stays = stayNames.map(name => findPlace('hotel', name)?.id).filter(Boolean)
  const contextKnown = RESTAURANTS.some(p => parks.includes(p.locationId) ||
    p.nearbyParkIds.some(id => parks.includes(id)) || stays.includes(p.locationId))
  const preferredResorts = preferredDiningResorts(parkIds, stayNames, ticketDays)
  const { period, style, budget, nearbyOnly } = preferences
  const candidates = RESTAURANTS.flatMap(place => {
    const name = normalisePlaceName(place.name)
    const character = hasCharacters(name, period)
    const lounge = place.category === 'Lounge / snacks'
    const quick = place.category === 'Quick service'
    const table = place.category === 'Table service'
    if (period === 'breakfast' && !character && !breakfastPlaces.has(name)) return []
    if (period === 'snack' && !snackPlaces.has(name) && !lounge) return []
    if ((period === 'lunch' || period === 'dinner') && (snackOnly.has(name) || (period === 'lunch' && noLunch.has(name)))) return []
    if (style === 'quick' && !quick || style === 'table' && !table ||
        style === 'character' && !character || style === 'lounge' && !lounge) return []
    const band = place.priceBand
    if (budget === 'value' && band !== 1 || budget === 'mid' && band !== 2 ||
        budget === 'special' && !(band && band >= 3)) return []
    const exact = parks.indexOf(place.locationId)
    const atStay = stays.includes(place.locationId)
    const nearby = place.nearbyParkIds.some(id => parks.includes(id))
    const otherResort = preferredResorts.size > 0 && !preferredResorts.has(place.resort)
    const distanceRank = exact >= 0 ? exact : atStay ? 4 : nearby ? 5 : 8
    if (nearbyOnly && (otherResort || (contextKnown && distanceRank === 8))) return []
    const rank = distanceRank + (otherResort ? 100 : 0)
    const reason = exact >= 0 ? 'At your planned activity' : atStay ? 'At your hotel' :
      nearby ? 'In the same resort area' : otherResort ? 'Other resort' : preferredResorts.has(place.resort) ? 'Elsewhere in your resort' : contextKnown ? 'Elsewhere in Orlando' : 'In the dining catalogue'
    return [{ place, reason, character, rank }]
  })
  const preferred = new Map(preferencesList.map(p => [p.placeId, p.priority === 'must' ? 0 : p.priority === 'want' ? 1 : p.priority === 'maybe' ? 2 : 3]))
  return candidates.sort((a, b) => a.rank - b.rank || (preferred.get(a.place.id) ?? 4) - (preferred.get(b.place.id) ?? 4) || a.place.name.localeCompare(b.place.name))
    .map(({ place, reason, character }) => ({ place, reason, character }))
}
