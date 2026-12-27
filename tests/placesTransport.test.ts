import { describe, expect, it } from 'vitest'
import { HOTELS, RESTAURANTS, PLACES, findPlace, suggestPlaces, restaurantParkId } from '../app/data/places'
import { DISNEY_DESTINATIONS, travelBetween } from '../app/data/disneyTransport'

describe('places',()=>{
  it('has unique identifiers and official HTTPS links',()=>{
    expect(new Set(PLACES.map(p=>p.id)).size).toBe(PLACES.length)
    expect(HOTELS.filter(p=>p.resort==='universal')).toHaveLength(11)
    expect(RESTAURANTS.length).toBeGreaterThan(150)
    expect(PLACES.every(p=>p.url.startsWith('https://') && p.location && p.price)).toBe(true)
  })
  it('ranks same-park dining ahead of nearby options, even on hopper days',()=>{
    const results=suggestPlaces('restaurant','',['hs','ep'],[],30)
    expect(results[0]?.locationId).toBe('hs')
    expect(results.some(p=>p.locationId==='ep')).toBe(true)
  })
  it('prefers the current hotel when the day has no park',()=>{
    const results=suggestPlaces('restaurant','',['pool'],["Disney's Contemporary Resort"])
    expect(results[0]?.locationId).toBe('contemporary')
  })
  it('puts the planned resort before the other resort, including on travel days', () => {
    for (const [park, expected] of [['mk', 'disney'], ['usf', 'universal']] as const) {
      const rows = suggestPlaces('restaurant', '', [park], [], 1000)
      const firstOther = rows.findIndex(p => p.resort !== expected)
      expect(firstOther).toBeGreaterThan(0)
      expect(rows.slice(firstOther).every(p => p.resort !== expected)).toBe(true)
    }
    expect(suggestPlaces('restaurant', '', ['travel'], ['Carribean Beach resort'], 12).every(p => p.resort === 'disney')).toBe(true)
    expect(suggestPlaces('restaurant', '', ['travel'], [], 12, { disney: 9, universal: 0 }).every(p => p.resort === 'disney')).toBe(true)
    expect(suggestPlaces('restaurant', '', ['mk'], ['Universal’s Aventura Hotel'], 12).every(p => p.resort === 'disney')).toBe(true)
  })
  it('searches accent and punctuation variants, allows custom values, and assigns actual parks only',()=>{
    expect(findPlace('restaurant','Satuli Canteen')?.locationId).toBe('ak')
    expect(findPlace('hotel','Pop Century')?.id).toBe('pop-century')
    expect(findPlace('restaurant','my own restaurant')).toBeUndefined()
    expect(restaurantParkId(findPlace('restaurant','Ohana')!)).toBeNull()
    expect(restaurantParkId(findPlace('restaurant','Garden Grill')!)).toBe('ep')
    expect(suggestPlaces('restaurant','toothsome',['mk'])[0]?.resort).toBe('universal')
  })
})
describe('Disney transport',()=>{
  it('joins the EPCOT monorail via TTC and gives a time range',()=>{
    const r=travelBetween('mk','ep')!
    expect(r.legs.map(l=>l.mode)).toEqual(['Monorail','Monorail'])
    expect(r.legs[0]?.to).toBe('ttc')
    expect(r.max).toBeGreaterThan(r.min)
  })
  it('can connect Skyliner destinations without routing through a ticketed park',()=>{
    const r=travelBetween('pop-century','hs')!
    expect(r.legs.some(l=>l.mode==='Skyliner')).toBe(true)
    expect(r.legs.some(l=>l.from==='ep'||l.to==='ep')).toBe(false)
  })
  it('adds access walks for dining locations and does not suggest a direct bus between hotels',()=>{
    const a=findPlace('restaurant','Chef Mickey\'s')!
    const b=findPlace('restaurant','Ohana')!
    const r=travelBetween(a.id,b.id)!
    expect(r.legs[0]?.from).toBe(a.id)
    expect(r.legs.at(-1)?.to).toBe(b.id)
    expect(r.legs.some(l=>l.mode==='Monorail'||l.mode==='Walk')).toBe(true)
  })
  it('models water park transfers and preserves unknown routes',()=>{
    const r=travelBetween('pop-century','typhoon-lagoon')!
    expect(r.legs.some(l=>l.to==='disney-springs')).toBe(true)
    expect(travelBetween('nonexistent','mk')).toBeNull()
    expect(travelBetween('four-seasons','mk')).toBeNull()
    expect(travelBetween('mk','mk')?.max).toBe(0)
    expect(new Set(DISNEY_DESTINATIONS.map(d=>d.id)).size).toBe(DISNEY_DESTINATIONS.length)
  })
})
