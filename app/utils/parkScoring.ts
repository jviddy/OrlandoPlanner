import { findPlace } from '../data/places'
import type { Stay } from '../types/trip'
import type { ParkScore } from './setupRecommendation'

export function makeParkScore(hotels: readonly Stay[], start: string, end: string, prediction: (date:string,park:string)=>{rating:number}|null): ParkScore {
  return (park,date)=>{
    const crowd=prediction(date,park)
    const stay=hotels.find(h=>date >= (h.startDate||start) && date < (h.endDate||end))
    const hotel=stay ? findPlace('hotel',stay.name) : undefined
    return (crowd ? (3-crowd.rating)*8 : 0) + (hotel?.nearbyParkIds.includes(park)?12:0)
  }
}
