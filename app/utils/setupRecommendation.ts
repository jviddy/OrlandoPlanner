import type { SetupDraft } from '~/stores/setup'

export interface SetupRecommendation {
  templateId: 'disney' | 'both'
  confidence: 'medium' | 'low'
  headline: string
  reasons: string[]
  tradeoffs: string[]
}

export function recommendSetup(input: Pick<SetupDraft, 'pace' | 'party' | 'priorities' | 'heatTolerance' | 'thrillLevel' | 'mustDoParks' | 'accessibility'>): SetupRecommendation {
  const wantsUniversal = input.priorities.includes('Universal parks') || input.mustDoParks.some((id) => ['usf', 'ioa', 'eu', 'vb'].includes(id))
  const templateId = wantsUniversal ? 'both' : 'disney'
  const reasons = [
    input.pace === 'relaxed' ? 'Regular recovery days reduce long park runs.' : input.pace === 'full' ? 'More park days match the fuller pace you selected.' : 'Park days and recovery time are kept in balance.',
    input.party === 'young-family' ? 'Shorter runs and flexible recovery time suit a young family.' : input.party === 'mixed' ? 'The mix leaves room for different ages and energy levels.' : 'The plan keeps headline parks while leaving evenings flexible.',
  ]
  if (wantsUniversal) reasons.push('Universal is included because it is one of your priorities or must-do parks.')
  if (input.heatTolerance === 'low') reasons.push('Low heat tolerance makes pool and recovery time especially useful.')
  if (input.accessibility.trim()) reasons.push('Your accessibility note is retained as a planning constraint for review.')
  const tradeoffs = [
    templateId === 'both' ? 'Covering both resorts creates more transfer and ticket complexity.' : 'This shape concentrates on Disney and leaves other resorts unset.',
    input.thrillLevel === 'low' ? 'Park choice still needs attraction-level checks for low-thrill preferences.' : 'Ride-level preferences are not used to promise exact attraction coverage.',
  ]
  return { templateId, confidence: input.mustDoParks.length || input.priorities.length ? 'medium' : 'low', headline: input.pace === 'relaxed' ? 'A recovery-first Orlando shape' : input.pace === 'full' ? 'A fuller park-focused shape' : 'A balanced Orlando shape', reasons, tradeoffs }
}

type PlanInput = Pick<SetupDraft,'pace'|'party'|'priorities'|'heatTolerance'|'thrillLevel'|'mustDoParks'|'ticketDays'|'bookings'>
export type ParkScore = (park: string, date: string) => number
const recovery = new Set(['travel','rest','pool','shop'])
const disney = ['mk','ep','hs','ak','typhoon-lagoon','blizzard-beach']
const universal = ['usf','ioa','eu','vb']
const resort = (park: string) => disney.includes(park) ? 'disney' : universal.includes(park) ? 'universal' : null

/** One deterministic planner shared by guided setup and itinerary suggestions. */
export function suggestParks(input: PlanInput, dates: string[], score: ParkScore = () => 0, locked: (string | null)[][] = []): (string | null)[] {
  const wants = (priority: string) => input.priorities.includes(priority)
  const remaining = { disney: input.ticketDays.disney || Infinity, universal: input.ticketDays.universal || Infinity }
  const visits = new Map<string,number>()
  function count(park: string) { visits.set(park,(visits.get(park)||0)+1) }
  const plan = dates.map((date,i) => {
    const fixed = (locked[i] || []).filter((p):p is string=>Boolean(p))
    for (const b of input.bookings) if (b.title.trim() && b.date===date && b.parkId && !fixed.includes(b.parkId)) fixed.push(b.parkId)
    for (const park of fixed) count(park)
    for (const key of new Set(fixed.map(resort))) if (key) remaining[key]--
    return fixed[0] || (i===0 || i===dates.length-1 ? 'travel' : null)
  })
  const includeUniversal = wants('Universal parks') || input.ticketDays.universal > 0 || input.mustDoParks.some(id => universal.includes(id))
  const includeDisney = wants('Disney parks') || input.ticketDays.disney > 0 || !includeUniversal || input.mustDoParks.some(id => disney.includes(id))
  const disneyOrder = input.thrillLevel === 'high' ? ['hs','ak','mk','ep'] : ['mk','ep','hs','ak']
  const universalOrder = input.thrillLevel === 'high' ? ['ioa','eu','usf'] : ['usf','eu','ioa']
  const rotation = includeUniversal && includeDisney
    ? [disneyOrder[0]!,universalOrder[0]!,disneyOrder[1]!,universalOrder[1]!,disneyOrder[2]!,universalOrder[2]!,disneyOrder[3]!]
    : includeUniversal ? universalOrder : disneyOrder
  const candidates = [...new Set([...input.mustDoParks,...rotation])]
  const gentle = input.party === 'young-family' || input.heatTolerance === 'low' || wants('Rest days')
  const limit = Math.max(1, ({relaxed:1,balanced:2,full:3})[input.pace]-Number(gentle))
  let run=0, breaks=0
  for (let i=0;i<plan.length;i++) {
    const fixed=plan[i]
    if(fixed){run=recovery.has(fixed)?0:run+1;continue}
    const prior=plan[i-1] || ''
    const next=plan[i+1] || ''
    const available=candidates.filter(park=>{const key=resort(park);return !key||remaining[key]>0})
    const scoreFor=(park:string)=>{
      const count=visits.get(park)||0
      const key=resort(park)
      const total=key ? [...visits].reduce((n,[id,v])=>n+(resort(id)===key?v:0),0) : 0
      return (!count&&input.mustDoParks.includes(park)?100:0) - count*35 - total*12
        - (park===prior||park===next?40:0) - candidates.indexOf(park)
        + Math.max(-25,Math.min(25,score(park,dates[i]!)))
    }
    const best=available.sort((a,b)=>scoreFor(b)-scoreFor(a))[0]
    if(run>=limit || !best || best===prior){plan[i]=wants('Shopping')&&breaks%2===0?'shop':input.heatTolerance==='low'&&breaks%2===0?'pool':prior==='rest'?'pool':'rest';breaks++;run=0;continue}
    plan[i]=best;count(best);const key=resort(best);if(key)remaining[key]--;run++
  }
  return plan
}
