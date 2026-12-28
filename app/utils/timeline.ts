import { travelBetween } from '../data/disneyTransport'
import { findPlace } from '../data/places'
import type { DayItem } from '../types/trip'
export function timeline(items: DayItem[], start = '') {
  let from = start
  let end: number | undefined
  return [...items].sort((a,b)=>(a.time || '99:99').localeCompare(b.time || '99:99')).map(item=>{
    const to = (item.kind === 'dining' ? findPlace('restaurant', item.title)?.id : '') || item.parkId || ''
    const route = item.time && from && to && from !== to ? travelBetween(from,to) : null
    const minutes = Number(item.time.slice(0,2))*60 + Number(item.time.slice(3))
    const tight = Boolean(item.time && end !== undefined && minutes < end + (route?.min ?? 0))
    const origin = from
    if(item.time){
      end = Math.max(end ?? 0, minutes + (item.duration || 0))
      from = to
    }
    return {item,route,origin,to,tight}
  })
}