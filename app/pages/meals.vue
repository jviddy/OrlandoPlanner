<script setup lang="ts">
import { plannedMeals, type BookingStatus } from '~/data/diningPlanner'
import { parseISO, useDates } from '~/composables/useDates'
import { useServerTrip } from '~/composables/useServerTrip'
import { parkName } from '~/data/parks'
useHead({ title: 'Meals · Orlando Planner' })
const store = useTripStore()
const { meta, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)
const { dowDayMon, time12 } = useDates()
const filter = ref<'all' | BookingStatus>('all')
const entries = computed(() => plannedMeals(store.days))
const counts = computed(() => ({
  book: entries.value.filter(x => x.status === 'book').length,
  booked: entries.value.filter(x => x.status === 'booked').length,
  check: entries.value.filter(x => x.status === 'check').length,
  'walk-in': entries.value.filter(x => x.status === 'walk-in').length,
}))
const filtered = computed(() => entries.value.filter(x => filter.value === 'all' || x.status === filter.value))
const groups = computed(() => store.days.map(day => ({ day, meals: filtered.value.filter(m => m.day.id === day.id) })).filter(g => g.meals.length))
const labels: Record<BookingStatus, string> = { book: 'Book ahead', booked: 'Booked', check: 'Check booking policy', 'walk-in': 'Usually walk-in' }
function markBooked(dayId: string, itemId: string) {
  if (readOnly.value) return
  const index = store.dayIndexById(dayId)
  if (index < 0) return
  store.updateItem(index, itemId, { state:'booked', anchor:'date' })
}
function removeMeal(dayId: string, itemId: string) {
  if (readOnly.value) return
  const index = store.dayIndexById(dayId)
  const item = store.days[index]?.items.find(item => item.id === itemId && item.kind === 'dining')
  if (!item) return
  if (window.confirm(`Remove ${item.title} from this day? This only removes it from your planner; it does not cancel a reservation.`)) {
    store.removeItem(index, itemId)
  }
}
onMounted(() => { if (!store.hasTrip) navigateTo('/new', { replace: true }) })
</script>

<template>
  <div class="screen dining-page">
    <ClientOnly>
      <template v-if="store.hasTrip">
        <header class="dining-head"><h1>Meals</h1><p>{{ store.displayName }} · {{ store.rangeLabel }}</p><TripNav active="meals" /></header>
        <div class="scroll dining-body">
          <DiningPlanTracker :read-only="readOnly" />
          <div class="dining-summary">
            <button type="button" :class="{active:filter === 'all'}" @click="filter='all'"><strong>{{ entries.length }}</strong> All meals</button>
            <button type="button" class="dining-summary__warn" :class="{active:filter === 'book'}" @click="filter='book'"><strong>{{ counts.book }}</strong> Book ahead</button>
            <button type="button" :class="{active:filter === 'booked'}" @click="filter='booked'"><strong>{{ counts.booked }}</strong> Booked</button>
            <button type="button" :class="{active:filter === 'check'}" @click="filter='check'"><strong>{{ counts.check }}</strong> Check policy</button>
            <button type="button" :class="{active:filter === 'walk-in'}" @click="filter='walk-in'"><strong>{{ counts['walk-in'] }}</strong> Walk-in</button>
          </div>
          <p class="dining-help">Book ahead flags table service and known reservation experiences. Confirm availability on the official site. Mark booked only after you have a reservation.</p>
          <div v-if="!filtered.length" class="dining-empty">{{ entries.length ? 'No meals with this status.' : 'No meals planned yet.' }} <NuxtLink v-if="!entries.length" to="/plan">Add meals to your plan →</NuxtLink></div>
          <section v-for="group in groups" :key="group.day.id" class="dining-group">
            <NuxtLink :to="{path:'/plan',query:{day:group.day.id}}" class="dining-date">{{ dowDayMon(parseISO(group.day.date)) }} <span>{{ parkName(group.day.parkId, store.customActivities) || 'No activity set' }}</span></NuxtLink>
            <article v-for="meal in group.meals" :key="meal.item.id" class="meal-row" :class="'meal-row--' + meal.status">
              <div class="meal-row__headline"><div><span class="meal-row__time">{{ time12(meal.item.time) || 'Any time' }}</span><h2>{{ meal.item.title }}</h2></div><span class="meal-row__badge" :class="'meal-row__badge--'+meal.status">{{ labels[meal.status] }}</span></div>
              <p v-if="meal.place">{{ meal.place.location }} · {{ meal.place.category }} · {{ meal.place.price }}</p>
              <div class="meal-row__actions">
                <a v-if="meal.place" :href="meal.place.url" target="_blank" rel="noopener noreferrer">{{ meal.place.linkLabel }} ↗</a>
                <a v-if="meal.status === 'book' && meal.place" :href="meal.place.resort === 'disney' ? 'https://disneyworld.disney.go.com/dine-res/' : 'https://www.universalorlando.com/web/en/us/plan-your-visit/dining-experiences/reservations'" target="_blank" rel="noopener noreferrer">Find reservations ↗</a>
                <NuxtLink :to="{path:'/plan',query:{day:group.day.id}}">Open day</NuxtLink>
                <button v-if="!readOnly" type="button" class="meal-row__remove" :aria-label="'Remove '+meal.item.title+' from plan'" title="Remove from plan" @click="removeMeal(group.day.id, meal.item.id)"><AppIcon name="trash" :size="15" /></button>
                <button v-if="!readOnly && (meal.status === 'book' || meal.status === 'check')" type="button" @click="markBooked(group.day.id,meal.item.id)">Mark booked</button>
              </div>
              <MealCreditEditor :day-id="group.day.id" :item="meal.item" :place="meal.place" :read-only="readOnly" />
            </article>
          </section>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.dining-page { background:var(--sand); }
.dining-head { flex:none; padding:12px 18px; background:var(--paper); border-bottom:1px solid var(--warm-rule); }
.dining-head h1 { font:700 23px var(--font-display); color:var(--text); }
.dining-head p { color:var(--text-muted); font-size:12px; margin-top:3px; }
.dining-body { padding:14px 14px 90px; }
.dining-summary { display:grid; grid-template-columns:repeat(auto-fit,minmax(92px,1fr)); gap:6px; }
.dining-summary button { background:#fff; border:1px solid var(--warm-border); border-radius:12px; padding:10px 5px; font-size:11px; font-weight:700; color:var(--text-muted); }
.dining-summary strong { display:block; font:700 21px var(--font-display); }
.dining-summary .active { border-color:var(--c-navy); box-shadow:0 0 0 1px var(--c-navy); }
.dining-summary .dining-summary__warn { color:#935910; background:#fff3d9; }
.dining-help { color:var(--text-muted); font-size:12px; margin:12px 0 20px; }
.dining-group { display:grid; gap:8px; margin-bottom:18px; }
.dining-date { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; color:var(--c-navy); font-weight:700; font-size:14px; }
.dining-date span { font-size:12px; color:var(--text-muted); }
.meal-row { padding:13px; border:1px solid var(--warm-border); border-radius:13px; background:white; display:grid; gap:8px; min-width:0; }
.meal-row--book { border-left:4px solid #d3a139; }
.meal-row__headline { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
.meal-row__headline div { min-width:0; }
.meal-row h2 { font-size:15px; overflow-wrap:anywhere; }
.meal-row__time,.meal-row p { color:var(--text-muted); font-size:12px; }
.meal-row__badge { flex:none; max-width:43%; text-align:center; padding:5px 8px; border-radius:8px; background:#eef0f4; font-size:11px; font-weight:700; }
.meal-row__badge--book { background:#fff0cd; color:#88580d; }
.meal-row__badge--booked { background:#e6f6ec; color:#256749; }
.meal-row__actions { display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:12px; color:var(--c-navy); font-weight:700; }
.meal-row__actions button { padding:8px 10px; background:var(--c-navy); color:white; border-radius:8px; margin-left:auto; }
.meal-row__actions .meal-row__remove { display:grid; place-items:center; padding:8px; background:transparent; color:var(--warn-ink); border:1px solid var(--warm-border); margin-left:0; }
.dining-empty { padding:18px; border:1px solid var(--warm-border); background:white; border-radius:12px; font-size:13px; color:var(--text-muted); }
</style>
