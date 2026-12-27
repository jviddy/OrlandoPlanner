import type { Day, DiningCredits, DiningPlanConfig, DiningPlanType } from '../types/trip'

export const CREDIT_KEYS = ['quick', 'table', 'snack'] as const
export type CreditKind = typeof CREDIT_KEYS[number]
export const CREDIT_LABELS: Record<CreditKind, string> = { quick: 'Quick service', table: 'Table service', snack: 'Snacks' }
export const DINING_PLANS: Record<DiningPlanType, { label: string; quick: number; table: number; snack: number }> = {
  'quick-service': { label: 'Quick-Service Dining Plan', quick: 2, table: 0, snack: 1 },
  'table-service': { label: 'Table-Service / Disney Dining Plan', quick: 1, table: 1, snack: 1 },
  deluxe: { label: 'Deluxe Table-Service Dining Plan (2027)', quick: 1, table: 2, snack: 1 },
}
export function emptyCredits(): DiningCredits { return { quick: 0, table: 0, snack: 0, redeemed: false } }
export function isDiningPlanType(value: unknown): value is DiningPlanType {
  return value === 'quick-service' || value === 'table-service' || value === 'deluxe'
}
export function validCreditCount(n: unknown): n is number { return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 200 }
export function validDiningPlan(nights: unknown, guests: unknown): boolean {
  return typeof nights === 'number' && Number.isInteger(nights) && nights >= 1 && nights <= 60 &&
    typeof guests === 'number' && Number.isInteger(guests) && guests >= 1 && guests <= 100
}
export function creditSummary(plan: DiningPlanConfig, days: readonly Day[]) {
  const totals = DINING_PLANS[plan.type]
  const meals = days.flatMap(day => day.items.filter(item => item.kind === 'dining' && item.diningCredits))
  return CREDIT_KEYS.map(kind => {
    const total = totals[kind] * plan.nights * plan.guests
    const allocated = meals.reduce((sum, item) => sum + (item.diningCredits?.[kind] ?? 0), 0)
    const redeemed = meals.reduce((sum, item) => sum + (item.diningCredits?.redeemed ? item.diningCredits[kind] : 0), 0)
    return { kind, label: CREDIT_LABELS[kind], total, allocated, redeemed, unallocated: total - allocated, remaining: total - redeemed }
  })
}
