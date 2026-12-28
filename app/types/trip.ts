import type { CustomActivity } from '~/data/parks'

export type WeekStart = 'sunday' | 'monday' | 'tripDay1'
export type SetupMode = 'self' | 'booked' | 'guided'
export type SeedStrategy = 'blank' | 'template' | 'generated'

export type ItemKind = 'dining' | 'fixed' | 'idea'
export type ItemState = 'booked' | 'idea'
export type ItemAnchor = 'date' | 'plan'

export type DiningPlanType = 'quick-service' | 'table-service' | 'deluxe'
export interface DiningPlanConfig {
  type: DiningPlanType
  /** Nights covered by the Disney package, not necessarily the whole trip. */
  nights: number
  /** Guests aged 3 or above included in the package. */
  guests: number
}
export interface DiningCredits {
  quick: number
  table: number
  snack: number
  redeemed: boolean
}

export interface AttractionWish {
  title: string
  location: string
  priority: 'must' | 'want' | 'maybe'
}
export interface DayItem {
  deadline?: string
  reference?: string
  duration?: number
  id: string
  title: string
  /** 'HH:MM' 24h, or '' for "no time yet". */
  time: string
  kind: ItemKind
  state: ItemState
  /** Date-fixed bookings stay on their real date; movable ideas travel with a future day reorder. */
  anchor: ItemAnchor
  /**
   * Set only when the item belongs to a different park than its day
   * (that mismatch is what raises the "reservation in the wrong park" alert).
   */
  parkId?: string | null
  /** Total credits allocated to this meal across the participating diners. */
  diningCredits?: DiningCredits | null
}

export interface Day {
  /** Stable local identity. The calendar date may change in later planning workflows. */
  id: string
  /** ISO date, yyyy-mm-dd. */
  date: string
  /** null = unassigned. */
  parkId: string | null
  /** Optional second park, for a park-hopper day. Only meaningful with `parkId` set. */
  secondParkId: string | null
  /** Optional third activity for a multi-activity day. */
  thirdParkId: string | null
  note: string
  items: DayItem[]
}

export interface TicketDays {
  disney: number
  universal: number
}

export interface Flight {
  id: string
  /** Free text, e.g. "MAN → MCO". Kept for backward compatibility. */
  route: string
  /** ISO date, or '' if not set. */
  date: string
  /** 'HH:MM' 24h, or '' for "no time yet". */
  departTime: string
  arriveTime: string
  /** Derived from the airport lookup; route is regenerated from these when both are set. */
  fromCode?: string
  fromName?: string
  toCode?: string
  toName?: string
}

export interface Stay {
  id: string
  name: string
  /** Optional ISO dates — set only when this stay doesn't cover the whole trip. */
  startDate?: string
  endDate?: string
}

/** Editable trip metadata used by forms before changes are committed. */
export interface TripDetailsDraft {
  name: string
  startDate: string
  endDate: string
  weekStart: WeekStart
  hotels: Stay[]
  ticketDays: TicketDays
  parkHopper: boolean
  flights: Flight[]
  carHire: string
  confirmationNumber: string
  bookingPhone: string
  partySize: number | null
}

export interface UndoEntry {
  label: string
  days: Array<{
    dayId: string
    parkId: string | null
    secondParkId: string | null
    thirdParkId: string | null
    /** Present for commands that also change the rest of the movable plan. */
    note?: string
    items?: DayItem[]
  }>
}

/** 'saved' means on the wishlist without a chosen priority. */
export type RestaurantPriority = 'must' | 'want' | 'maybe' | 'saved'
export interface RestaurantPreference { placeId: string; priority: RestaurantPriority }

export interface TripState {
  version: number
  /** Stable identity used by the repository boundary and future URLs. */
  tripId: string
  /** Flips true once a template has been chosen (trip left the gate). */
  created: boolean
  setupMode: SetupMode
  seedStrategy: SeedStrategy

  name: string
  startDate: string
  endDate: string
  /** Which day starts a row in the overview grid. */
  weekStart: WeekStart

  /** Split stay: [] | [hotel1] | [hotel1, hotel2]. */
  hotels: Stay[]
  ticketDays: TicketDays
  parkHopper: boolean
  /** [] | [outbound] | [outbound, return] | more, for connections/multi-city. */
  flights: Flight[]
  carHire: string

  /** Sensitive booking details — redacted for viewers, unlisted, and public reads. */
  confirmationNumber: string
  bookingPhone: string
  partySize: number | null

  days: Day[]
  /** Optional on older trip data; migrated to an empty list. */
  wishes?: AttractionWish[]
  restaurantPreferences?: RestaurantPreference[]
  diningPlan?: DiningPlanConfig | null

  /** User-defined off-park options, added from the quick-assign sheet. */
  customActivities: CustomActivity[]

  /** Days removed by a date-range change, retained so the user can recover them. */
  recovery: {
    removedDays: Day[]
    updatedAt: string
  }

  /** Transient UI: which day the quick-assign sheet / day view is looking at. */
  selectedDay: number | null
  sheetOpen: boolean
  /** Day index to play the "pop" animation on after an assignment. */
  justSet: number | null
  /** Transient single-step history for immediate planning actions. */
  undo: UndoEntry | null
  /** Transient most-recently chosen activities for the continuous editor. */
  recentActivityIds: string[]
}
