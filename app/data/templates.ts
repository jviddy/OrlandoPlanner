/**
 * Trip templates. A template only lays down day TYPES (park id per day).
 * Whatever the pattern says, day 1 and the final day are always forced to
 * `travel`. `blank` leaves every day unassigned.
 *
 * Preview circles on the picker card are a literal miniature of the pattern.
 */
import { suggestParks, type ParkScore } from '../utils/setupRecommendation'
import type { TicketDays } from '../types/trip'

export interface Template {
  id: 'blank' | 'disney' | 'both'
  name: string
  meta: string
  blurb: string
  /** Seed sequence. Travel markers are treated as boundaries, never cycled into the middle. */
  pattern: string[] | null
}

export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Blank slate',
    meta: '0 days set',
    blurb: 'Every day empty. Build it your way.',
    pattern: null,
  },
  {
    id: 'disney',
    name: 'First timer Disney',
    meta: 'Disney only',
    blurb: 'Four parks, a repeat of the big two, and a rest day after every three.',
    pattern: [
      'travel', 'mk', 'ep', 'pool', 'hs', 'ak', 'shop', 'mk', 'ep', 'rest',
      'hs', 'ak', 'pool', 'mk', 'travel',
    ],
  },
  {
    id: 'both',
    name: 'Best of both worlds',
    meta: 'Disney + Universal',
    blurb:
      'A balanced mix of Disney and Universal parks, with time to recover.',
    pattern: [
      'travel', 'eu', 'usf', 'ioa', 'pool', 'eu', 'shop', 'vb', 'rest', 'mk',
      'ep', 'hs', 'pool', 'ak', 'mk', 'rest', 'travel',
    ],
  },
]

export function templatePlan(pattern: string[] | null, n: number, dates?: string[], ticketDays: TicketDays = {disney:0,universal:0}, locked: (string|null)[][] = [], score?: ParkScore): Array<string | null> {
  if (!pattern || n <= 0) return Array.from({ length: Math.max(0,n) }, () => null)
  const both = pattern.some(id=>['usf','ioa','eu','vb'].includes(id))
  return suggestParks({
    pace:'full',party:'adults',heatTolerance:'medium',thrillLevel:'mixed',
    priorities: both ? ['Disney parks','Universal parks'] : ['Disney parks'],
    mustDoParks:[],ticketDays:both?ticketDays:{...ticketDays,universal:0},bookings:[],
  },dates || Array.from({length:n},(_,i)=>String(i)),score,locked)
}
export function templateParkId(pattern: string[] | null, i: number, n: number): string | null {
  return templatePlan(pattern,n)[i] ?? null
}
