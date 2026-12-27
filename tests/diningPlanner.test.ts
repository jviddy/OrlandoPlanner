import { describe, expect, it } from 'vitest'
import { mealBookingStatus, plannedMeals, restaurantWishlist, type RestaurantFilters } from '../app/data/diningPlanner'
import { findPlace } from '../app/data/places'
import { recommendMeals } from '../app/data/mealRecommendations'
import type { Day, DayItem } from '../app/types/trip'

const item = (title: string, time = '', state: DayItem['state'] = 'idea'): DayItem => ({ id: title, title, time, kind: 'dining', state, anchor: state === 'booked' ? 'date' : 'plan', parkId: null })
const day = (date: string, items: DayItem[]): Day => ({ id: date, date, parkId: 'mk', secondParkId: null, thirdParkId: null, note: '', items })
const filters: RestaurantFilters = { query:'', category:'', resort:'', location:'', price:'', selectedOnly:false, sort:'priority' }
const cosmic = findPlace('restaurant','Cosmic Rays')!
const castle = findPlace('restaurant',"Cinderella's Royal Table")!
describe('dining planner', () => {
  it('distinguishes confirmed, recommended, walk-in and unknown meals', () => {
    expect(mealBookingStatus(item("Cinderella's Royal Table"))).toBe('book')
    expect(mealBookingStatus(item("Oga's Cantina"))).toBe('book')
    expect(mealBookingStatus(item('Cosmic Rays'))).toBe('walk-in')
    expect(mealBookingStatus(item('Unknown restaurant'))).toBe('check')
    expect(mealBookingStatus(item('Unknown restaurant', '', 'booked'))).toBe('booked')
  })
  it('sorts by date and time and excludes ideas unrelated to dining', () => {
    const rows = plannedMeals([day('2027-04-02',[item('Cosmic Rays')]), day('2027-04-01',[item('Cosmic Rays','18:00'), item('Chef Mickey\'s','08:00'), {...item('Parade'),kind:'idea'}])])
    expect(rows.map(r=>r.item.title)).toEqual(["Chef Mickey's",'Cosmic Rays','Cosmic Rays'])
  })
  it('filters wishlist by location, style and price', () => {
    const rows = restaurantWishlist([], {...filters, location:'mk', category:'Quick service',price:'1'})
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every(r=>r.place.locationId==='mk' && r.place.category==='Quick service' && r.place.priceBand===1)).toBe(true)
  })
  it('sorts saved priorities and cost independently', () => {
    const prefs = [{placeId:castle.id, priority:'must' as const},{placeId:cosmic.id, priority:'maybe' as const}]
    expect(restaurantWishlist(prefs,{...filters,selectedOnly:true}).map(r=>r.place.id)).toEqual([castle.id,cosmic.id])
    expect(restaurantWishlist(prefs,{...filters,selectedOnly:true,sort:'cost'}).map(r=>r.place.id)).toEqual([cosmic.id,castle.id])
  })
  it('includes unprioritised saved places and ranks them after explicit priorities', () => {
    const prefs = [{placeId:castle.id, priority:'maybe' as const},{placeId:cosmic.id, priority:'saved' as const}]
    const rows = restaurantWishlist(prefs,{...filters,selectedOnly:true})
    expect(rows.map(r=>r.place.id)).toEqual([castle.id,cosmic.id])
    expect(rows[1]?.priority).toBe('saved')
  })
  it('prioritises wishlist choices within the same location', () => {
    const rows = recommendMeals({period:'lunch',style:'quick',budget:'any',nearbyOnly:true},['mk'],[],[{placeId:cosmic.id,priority:'must'}])
    expect(rows[0]?.place.id).toBe(cosmic.id)
  })
})
