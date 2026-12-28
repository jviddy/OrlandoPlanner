<script setup lang="ts">
import { horizontalSwipeDirection, type SwipePoint } from '~/utils/swipe'
import { useServerTrip } from '~/composables/useServerTrip'

useHead({ title: 'Plan · Orlando Planner' })

const store = useTripStore()
const route = useRoute()
const router = useRouter()
const { meta, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)
const selectedIndex = computed(() => store.selectedDay ?? 0)
const selectedDay = computed(() => store.days[selectedIndex.value] ?? null)
const { dayCell } = useDayCell()
const { dowDayMon, parseISO } = useDates()
const board = ref<HTMLElement | null>(null)
const detailEditor = ref<{ index: number; action: 'meal' | 'booking' | 'idea' | 'edit' } | null>(null)
const dayTransition = ref<'day-next' | 'day-previous'>('day-next')
let swipeStart: SwipePoint | null = null
const nextUnsetIndex = computed(() => {
  for (let offset = 1; offset < store.days.length; offset++) {
    const index = (selectedIndex.value + offset) % store.days.length
    if (!store.days[index]?.parkId) return index
  }
  return -1
})

function routeIndex(): number {
  const id = typeof route.query.day === 'string' ? route.query.day : ''
  const found = store.dayIndexById(id)
  return found >= 0 ? found : Math.max(0, Math.min(store.selectedDay ?? 0, store.days.length - 1))
}
function select(index: number) {
  const day = store.days[index]
  if (!day) return
  if (index !== selectedIndex.value) dayTransition.value = index > selectedIndex.value ? 'day-next' : 'day-previous'
  store.selectDay(index)
  router.replace({ path: '/plan', query: { day: day.id } })
}
function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('button, input, textarea, select, a, [contenteditable="true"]'))
}
function startDaySwipe(event: TouchEvent) {
  const touch = event.touches[0]
  swipeStart = touch && !isInteractiveTarget(event.target)
    ? { x: touch.clientX, y: touch.clientY, at: Date.now() }
    : null
}
function finishDaySwipe(event: TouchEvent) {
  const touch = event.changedTouches[0]
  const start = swipeStart
  swipeStart = null
  if (!start || !touch) return
  const direction = horizontalSwipeDirection(start, { x: touch.clientX, y: touch.clientY, at: Date.now() })
  if (!direction) return
  select(selectedIndex.value + direction)
}
function openDetails(index: number, action: 'meal' | 'booking' | 'idea' | 'edit' = 'edit') {
  if (readOnly.value) return
  if (!store.days[index]) return
  store.selectDay(index)
  detailEditor.value = { index, action }
}
function changeFromDetails(index: number) {
  if (readOnly.value) return
  detailEditor.value = null
  nextTick(() => store.openSheet(index))
}
function nextUnset() {
  if (nextUnsetIndex.value >= 0) select(nextUnsetIndex.value)
}
function scrollBoardToSelected() {
  nextTick(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    board.value?.querySelector<HTMLElement>('.day-option.current')
      ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' })
  })
}
function onPlanKeydown(event: KeyboardEvent) {
  if (detailEditor.value || store.sheetOpen || event.altKey || event.ctrlKey || event.metaKey) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, button, [contenteditable="true"]')) return
  if (event.key === 'ArrowLeft' && selectedIndex.value > 0) {
    event.preventDefault()
    select(selectedIndex.value - 1)
  } else if (event.key === 'ArrowRight' && selectedIndex.value < store.days.length - 1) {
    event.preventDefault()
    select(selectedIndex.value + 1)
  }
}
onMounted(() => {
  if (!store.hasTrip) return navigateTo('/new', { replace: true })
  select(routeIndex())
  window.addEventListener('keydown', onPlanKeydown)
})
watch(() => route.query.day, () => { if (store.hasTrip) store.selectDay(routeIndex()) })
watch(selectedIndex, scrollBoardToSelected)
onBeforeUnmount(() => window.removeEventListener('keydown', onPlanKeydown))
</script>

<template>
  <div class="screen plan-page">
    <ClientOnly>
      <template v-if="store.hasTrip && selectedDay">
        <header class="plan-head">
          <div class="plan-head__trip">
            <div><p>{{ store.displayName }}</p><span>{{ store.rangeLabel }}</span></div>
            <div class="plan-head__actions">
              <NuxtLink v-if="!readOnly" to="/templates?reapply=1&return=plan">Templates</NuxtLink>
              <button v-if="nextUnsetIndex >= 0" type="button" @click="nextUnset">Next unset · {{ store.unsetDays }} left</button>
            </div>
          </div>
          <p v-if="readOnly" class="plan-head__readonly">View only · Ask the owner for editor access to make changes.</p>
          <TripNav active="plan" />
        </header>
        <PlanDateRail :selected-index="selectedIndex" @select="select" />
        <div class="plan-mobile scroll" @touchstart.passive="startDaySwipe" @touchend="finishDaySwipe" @touchcancel="swipeStart = null">
          <Transition :name="dayTransition" mode="out-in">
            <PlanDayCard :key="selectedDay.id" :index="selectedIndex" selected :read-only="readOnly" @change="store.openSheet(selectedIndex)" @add-meal="openDetails(selectedIndex, 'meal')" @add-booking="openDetails(selectedIndex, 'booking')" @add-idea="openDetails(selectedIndex, 'idea')" @edit-details="openDetails(selectedIndex)" />
          </Transition>
          <div class="plan-mobile__steps">
            <button type="button" :disabled="selectedIndex === 0" @click="select(selectedIndex - 1)">← Previous</button>
            <button type="button" :disabled="selectedIndex === store.days.length - 1" @click="select(selectedIndex + 1)">Next →</button>
          </div>
        </div>
        <div ref="board" class="plan-board" aria-label="Trip plan board">
          <div class="day-options">
            <button type="button" v-for="(day,i) in store.days" :key="day.id" class="day-option" :class="{current:i===selectedIndex}" :aria-current="i===selectedIndex?'date':undefined" @click="select(i)">
              <DayCircle :park-id="day.parkId" :size="34" flat />
              <span><small>{{ dowDayMon(parseISO(day.date)) }}</small>{{ dayCell(i).short || 'Choose activities' }}</span>
            </button>
          </div>
          <div class="day-pane" :key="selectedDay.id"><PlanDayCard :key="selectedDay.id" :index="selectedIndex" selected :read-only="readOnly" @change="store.openSheet(selectedIndex)" @add-meal="openDetails(selectedIndex, 'meal')" @add-booking="openDetails(selectedIndex, 'booking')" @add-idea="openDetails(selectedIndex, 'idea')" @edit-details="openDetails(selectedIndex)" /></div>
        </div>
        <PlanDetailsSheet v-if="detailEditor" :index="detailEditor.index" :initial-action="detailEditor.action" @close="detailEditor = null" @change-day="changeFromDetails(detailEditor.index)" />
      </template>
      <div v-else class="plan-loading" />
      <template #fallback><div class="plan-loading" /></template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.plan-page { background:var(--sand); }
.plan-loading { flex:1; background:var(--sand); }
.plan-head { flex:none; padding:10px 18px 8px; background:var(--paper); border-bottom:1px solid var(--warm-rule); }
.plan-head__trip { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.plan-head__trip p { font:700 20px/1.1 var(--font-display); color:var(--text); }
.plan-head__trip span { display:block; margin-top:3px; color:var(--text-faint); font-size:11.5px; }
.plan-head__actions { display:flex; align-items:center; gap:8px; }
.plan-head__actions a { color:var(--c-navy); font-size:11px; font-weight:700; }
.plan-head__trip button { flex:none; padding:8px 10px; border-radius:var(--r-pill); background:var(--c-navy); color:#fff; font-size:11px; font-weight:700; }
.plan-head__readonly { margin-top:7px; padding:7px 10px; border-radius:8px; background:#eef3fc; color:var(--text-muted); font-size:11px; }
.plan-mobile { padding:4px 14px 90px; touch-action:pan-y; }
.plan-mobile :deep(.plan-card) { margin-inline:auto; }
.plan-mobile__steps { display:flex; justify-content:space-between; gap:10px; width:min(100%, 420px); margin:12px auto 0; }
.plan-mobile__steps button { padding:10px; color:var(--c-navy); font-size:12px; font-weight:700; }
.plan-mobile__steps button:disabled { color:var(--text-dim); }
.plan-board { display:none; }
.day-next-enter-active,.day-next-leave-active,.day-previous-enter-active,.day-previous-leave-active { transition:opacity .18s ease, transform .18s ease; }
.day-next-enter-from,.day-previous-leave-to { opacity:0; transform:translateX(16px); }
.day-next-leave-to,.day-previous-enter-from { opacity:0; transform:translateX(-16px); }
@media (prefers-reduced-motion: reduce) { .day-next-enter-active,.day-next-leave-active,.day-previous-enter-active,.day-previous-leave-active { transition:none; } }
@media (min-width:760px) {
  .plan-page { max-width:none; }
  .plan-head { padding-inline:max(24px, calc((100vw - 1180px) / 2)); }
  .plan-head :deep(.trip-nav) { max-width:760px; }
  .plan-page :deep(.date-rail) { padding-inline:max(24px, calc((100vw - 1180px) / 2)); }
  .plan-mobile { display:none; }
  .plan-board { flex:1; min-height:0; display:grid; grid-template-columns:minmax(215px,32%) minmax(0,1fr); gap:16px; padding:12px 20px 20px }
  .day-options,.day-pane { overflow:auto; padding:4px; min-height:0 }
  .day-option { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:10px; background:white; border:1px solid var(--warm-border); border-radius:13px; margin-bottom:6px; font-size:13px; font-weight:700 }
  .day-option small { display:block; font-size:11px; color:var(--text-muted); margin-bottom:4px }
  .day-option.current { border-color:var(--c-navy); background:#edf4ff; color:var(--c-navy) }
  .day-pane :deep(.plan-card) { width:100%; min-width:0; min-height:0 }
  .plan-page :deep(.date-rail){display:none}
}
</style>
