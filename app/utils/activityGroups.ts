import type { TicketDays } from '~/types/trip'
import type { ResortKey } from '~/data/parks'

/** Keep the selector compact without hiding activities already selected for the day. */
export function initialActivityGroups(tickets: TicketDays, selectedGroups: readonly ResortKey[] = []): Set<string> {
  const disney = tickets.disney > 0
  const universal = tickets.universal > 0
  const open = new Set<string>()
  // No ticket information: preserve both of the main resort choices.
  if (disney || !universal) open.add('disney')
  if (universal || !disney) open.add('universal')
  for (const group of selectedGroups) open.add(group)
  return open
}
