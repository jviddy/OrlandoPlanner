<script setup lang="ts">
import { horizontalSwipeDirection, type SwipePoint } from '~/utils/swipe'
import { useServerTrip } from '~/composables/useServerTrip'

useHead({ title: 'Plan · Orlando Planner' })

const store = useTripStore()
const route = useRoute()
const router = useRouter()
const { meta, syncStatus, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)
const selectedIndex = computed(() => store.selectedDay ?? 0)
const selectedDay = computed(() => store.days[selectedIndex.value] ?? null)
const { dayCell } = useDayCell()
const { dowDayMon, parseISO } = useDates()
const board = ref<HTMLElement | null>(null)
const detailEditor = ref<{ index: number; action: 'meal' | 'booking' | 'idea' | 'edit' } | null>(null)
const drag = ref(0)
const direction = ref(1)
const mobileDays = computed(() => {
  const current = selectedIndex.value
  const neighbour = current + (drag.value < 0 ? 1 : -1)
  return drag.value && store.days[neighbour] ? [current, neighbour] : [current]
})
let swipeStart: SwipePoint | null = null
let horizontal = false
function cancelSwipe() {
  swipeStart = null
  horizontal = false
  drag.value = 0
}
function moveDaySwipe(event: TouchEvent) {
  const touch = event.touches[0]
  if (!swipeStart) return
  if (!touch || event.touches.length !== 1) return cancelSwipe()
  const dx = touch.clientX - swipeStart.x
  const dy = touch.clientY - swipeStart.y
  if (!horizontal) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return
    if (Math.abs(dx) < Math.abs(dy) * 1.25) return cancelSwipe()
    horizontal = true
  }
  direction.value = dx < 0 ? 1 : -1
  const width = (event.currentTarget as HTMLElement).clientWidth
  drag.value = store.days[selectedIndex.value + direction.value]
    ? Math.max(-width, Math.min(width, dx))
    : Math.sign(dx) * Math.min(28, Math.abs(dx) / 5)
}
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
  cancelSwipe()
  if (index !== selectedIndex.value) direction.value = index > selectedIndex.value ? 1 : -1
  store.selectDay(index)
  router.replace({ path: '/plan', query: { day: day.id } })
}
function pickFromSidebar(index: number) {
  select(index)
  if (!readOnly.value) store.openSheet(index)
}
function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('button, input, textarea, select, a, [contenteditable="true"]'))
}
function startDaySwipe(event: TouchEvent) {
  const touch = event.touches[0]
  cancelSwipe()
  swipeStart = event.touches.length === 1 && touch && !isInteractiveTarget(event.target)
    ? { x: touch.clientX, y: touch.clientY, at: Date.now() }
    : null
}
function finishDaySwipe(event: TouchEvent) {
  const touch = event.changedTouches[0]
  const start = swipeStart
  const distance = drag.value
  cancelSwipe()
  if (!start || !touch) return
  if (Math.abs(distance) > (event.currentTarget as HTMLElement).clientWidth * 0.35) {
    select(selectedIndex.value + (distance < 0 ? 1 : -1))
    return
  }
  // Let a deliberate long drag complete even when it exceeds the flick timeout.
  const step = horizontalSwipeDirection(start, { x: touch.clientX, y: touch.clientY, at: Date.now() })
  if (!step) return
  select(selectedIndex.value + step)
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
  scrollBoardToSelected()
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
          <small class="sync" role="status">{{ readOnly ? 'View only' : ({device:'On this device',saving:'Saving…',saved:'Cloud saved',offline:'Offline · pending',error:'Save failed',conflict:'Save conflict',readonly:'View only'})[syncStatus] }}</small>
        </header>
        <PlanDateRail :selected-index="selectedIndex" @select="select" />
        <TransitionGroup tag="div" name="slide" class="plan-mobile"
          :class="{ dragging: drag !== 0 }" :style="{ '--direction': direction }"
          @touchstart.passive="startDaySwipe" @touchmove.passive="moveDaySwipe"
          @touchend="finishDaySwipe" @touchcancel="cancelSwipe">
          <div v-for="i in mobileDays" :key="store.days[i]!.id" class="day-slide scroll"
            :inert="i !== selectedIndex" :style="{ '--offset': (i - selectedIndex) * 100 + '%', '--drag': drag + 'px' }">
            <PlanDayCard :index="i" selected :read-only="readOnly" @change="store.openSheet(i)" @add-meal="openDetails(i, 'meal')" @add-booking="openDetails(i, 'booking')" @add-idea="openDetails(i, 'idea')" @edit-details="openDetails(i)" />
            <div class="plan-mobile__steps">
              <button type="button" :disabled="i === 0" @click="select(i - 1)">← Previous</button>
              <button type="button" :disabled="i === store.days.length - 1" @click="select(i + 1)">Next →</button>
            </div>
          </div>
        </TransitionGroup>
        <div ref="board" class="plan-board" aria-label="Trip plan board">
          <div class="day-options">
            <div v-for="(day,i) in store.days" :key="day.id" class="day-option" :class="{current:i===selectedIndex}">
              <button type="button" class="day-option__circle"
                :aria-label="readOnly ? `Day ${i+1} details` : `Choose headline activities for day ${i+1}`"
                @click="pickFromSidebar(i)">
                <DayCircle :park-id="day.parkId" :second-park-id="day.secondParkId" :third-park-id="day.thirdParkId" :size="34" flat />
              </button>
              <button type="button" class="day-option__details" :aria-current="i===selectedIndex?'date':undefined" @click="select(i)">
                <small>{{ dowDayMon(parseISO(day.date)) }}</small>{{ dayCell(i).short || 'Day details' }}
              </button>
            </div>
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
.plan-mobile { position:relative; flex:1; min-height:0; overflow:clip; touch-action:pan-y pinch-zoom; }
.day-slide {
  position:absolute; inset:0; touch-action:pan-y pinch-zoom; padding:4px 14px 90px;
  transform:translate3d(calc(var(--offset) + var(--drag)),0,0);
  transition:transform .26s cubic-bezier(.22,.7,.25,1);
}
/* Positions are already animated by transform. Skip Vue's list reordering animation. */
.day-slide.slide-move, .dragging .day-slide { transition:none; }
.plan-mobile:not(.dragging) .slide-enter-from { transform:translateX(calc(100% * var(--direction))); }
.slide-leave-active { pointer-events:none; }
.day-slide.slide-leave-to { transform:translateX(calc(-100% * var(--direction))); }
/* Cancelled swipe: return the preview to its own side. */
.day-slide[inert].slide-leave-to { transform:translateX(var(--offset)); }
@media (prefers-reduced-motion: reduce) { .day-slide { transition:none; } }
.plan-mobile :deep(.plan-card) { margin-inline:auto; }
.plan-mobile__steps { display:flex; justify-content:space-between; gap:10px; width:min(100%, 420px); margin:12px auto 0; }
.plan-mobile__steps button { padding:10px; color:var(--c-navy); font-size:12px; font-weight:700; }
.plan-mobile__steps button:disabled { color:var(--text-dim); }
.plan-board { display:none; }
@media (min-width:760px) {
  .plan-page { max-width:none; }
  .plan-head { padding-inline:24px; }
  .plan-head :deep(.trip-nav) { max-width:760px; }
  .plan-page :deep(.date-rail) { padding-inline:max(24px, calc((100vw - 1180px) / 2)); }
  .plan-mobile { display:none; }
  .plan-board { flex:1; min-height:0; display:grid; grid-template-columns:minmax(215px,32%) minmax(0,1fr); gap:16px; padding:12px 20px 20px }
  .day-options,.day-pane { overflow:auto; padding:4px; min-height:0 }
  .day-option { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:10px; background:white; border:1px solid var(--warm-border); border-radius:13px; margin-bottom:6px; font-size:13px; font-weight:700 }
  .day-option__circle { display:grid; place-items:center; flex:none; width:44px; height:44px; border-radius:50% }
  .day-option__details { flex:1; align-self:stretch; text-align:left }
  .day-option small { display:block; font-size:11px; color:var(--text-muted); margin-bottom:4px }
  .day-option.current { border-color:var(--c-navy); background:#edf4ff; color:var(--c-navy) }
  .day-pane :deep(.plan-card) { width:100%; min-width:0; min-height:0 }
  .plan-page :deep(.date-rail){display:none}
}
.sync{display:none}
@media(max-width:759px){
  .plan-head{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px;padding:7px 14px}
  .plan-head__trip,.plan-head__readonly{grid-column:1/-1}
  .plan-head__trip p{font-size:14px}
  .plan-head__trip span{display:none}
  .plan-head__trip button{padding:5px 8px}
  .plan-head :deep(.view-picker){justify-self:start}
  .sync{display:block;color:var(--text-muted);font-size:11px}
}
</style>
