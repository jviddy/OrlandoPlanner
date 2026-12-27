import type { TicketDays } from '~/types/trip'
import type { ResortKey } from '~/data/parks'

export const OTHER_ACTIVITY_GROUP = 'other-activities'
export function isOtherActivityGroup(group: ResortKey): boolean {
  return group !== 'disney' && group !== 'universal' && group !== 'off'
}

/** Keep the selector compact without hiding activities already selected for the day. */
export function initialActivityGroups(tickets: TicketDays, selectedGroups: readonly ResortKey[] = []): Set<string> {
  const disney = tickets.disney > 0
  const universal = tickets.universal > 0
  const open = new Set<string>()
  // No ticket information: preserve both of the main resort choices.
  if (disney || !universal) open.add('disney')
  if (universal || !disney) open.add('universal')
  for (const group of selectedGroups) {
    if (isOtherActivityGroup(group)) open.add(OTHER_ACTIVITY_GROUP)
    open.add(group)
  }
  return open
}
