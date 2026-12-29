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

/** Keep travel days and dated commitments in place while filling the remaining days. */
export function suggestParks(input: SetupDraft, dates: string[]): (string | null)[] {
  const wants = (priority: string) => input.priorities.includes(priority)
  const disney = input.thrillLevel === 'high' ? ['hs', 'ak', 'mk', 'ep'] : ['mk', 'ep', 'hs', 'ak']
  const universal = input.thrillLevel === 'high' ? ['ioa', 'eu', 'usf'] : ['usf', 'eu', 'ioa']
  const resort = (park: string) => disney.includes(park) ? 'disney' : universal.includes(park) ? 'universal' : null
  const remaining = {
    disney: input.ticketDays.disney || Infinity,
    universal: input.ticketDays.universal || Infinity,
  }
  function usePass(park: string) {
    const key = resort(park)
    if (key) remaining[key]--
  }
  const plan = dates.map((date, i) => {
    const fixed = input.bookings.find(b => b.title.trim() && b.date === date && b.parkId)?.parkId
    if (fixed) {
      usePass(fixed)
      return fixed
    }
    return i === 0 || i === dates.length - 1 ? 'travel' : null
  })
  const includeUniversal = wants('Universal parks') || input.ticketDays.universal > 0 || input.mustDoParks.some(id => universal.includes(id))
  const includeDisney = wants('Disney parks') || input.ticketDays.disney > 0 || !includeUniversal || input.mustDoParks.some(id => disney.includes(id))
  const rotation = includeUniversal && includeDisney
    ? [disney[0]!, universal[0]!, disney[1]!, universal[1]!, disney[2]!, universal[2]!, disney[3]!]
    : includeUniversal ? universal : disney
  const queue = [...new Set([...input.mustDoParks.filter(id => !plan.includes(id)), ...rotation])]
  const gentle = input.party === 'young-family' || input.heatTolerance === 'low' || wants('Rest days')
  const limit = Math.max(1, ({ relaxed: 1, balanced: 2, full: 3 })[input.pace] - Number(gentle))
  let run = 0
  let breaks = 0
  for (let i = 0; i < plan.length; i++) {
    if (plan[i]) {
      run = plan[i] === 'travel' ? 0 : run + 1
      continue
    }
    const index = queue.findIndex(id => {
      const key = resort(id)
      return !key || remaining[key] > 0
    })
    if (run >= limit || index < 0) {
      plan[i] = wants('Shopping') && breaks % 2 === 0 ? 'shop' : input.heatTolerance === 'low' && breaks % 2 === 0 ? 'pool' : 'rest'
      breaks++
      run = 0
      continue
    }
    const park = queue.splice(index, 1)[0]!
    plan[i] = park
    usePass(park)
    if (rotation.includes(park)) queue.push(park)
    run++
  }
  return plan
}
