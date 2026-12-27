<script setup lang="ts">
import { RESTAURANTS, findPlace, restaurantParkId, type Place } from '~/data/places'
import { parkName } from '~/data/parks'
import { parseISO, useDates } from '~/composables/useDates'
import { restaurantWishlist, restaurantLocationGroups, PRIORITY_LABELS, type RestaurantSort } from '~/data/diningPlanner'
import type { RestaurantPriority } from '~/types/trip'
import { useServerTrip } from '~/composables/useServerTrip'
useHead({ title: 'Restaurant wishlist · Orlando Planner' })
const store = useTripStore()
const { meta, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)
const query = ref('')
const category = ref('')
const resort = ref('')
const location = ref('')
const price = ref('')
const selectedOnly = ref(false)
const sort = ref<RestaurantSort>('priority')
const limit = ref(30)
const { dowDayMon } = useDates()
const addingId = ref('')
const addDayId = ref('')
const addTime = ref('')
const addedMeal = ref<{ placeId: string; dayId: string; label: string } | null>(null)
const activeRestaurant = computed(() => RESTAURANTS.find(place => place.id === addingId.value))
const dayOptions = computed(() => {
  const place = activeRestaurant.value
  if (!place) return []
  return store.days.map(day => {
    const parks = [day.parkId, day.secondParkId, day.thirdParkId]
    const exact = parks.includes(place.locationId)
    const atHotel = store.hotelsForDate(day.date).some(name => findPlace('hotel', name)?.id === place.locationId)
    const nearby = place.nearbyParkIds.some(id => parks.includes(id))
    const rank = exact ? 0 : atHotel ? 1 : nearby ? 2 : 3
    const activities = parks.filter((id): id is string => Boolean(id)).map(id => parkName(id, store.customActivities)).join(' + ')
    const label = `${dowDayMon(parseISO(day.date))} · ${activities || 'No activity set'}${atHotel && !exact ? ' · At your hotel' : ''}`
    return { id: day.id, date: day.date, label, rank }
  }).sort((a, b) => a.rank - b.rank || a.date.localeCompare(b.date))
})
const suggestedDays = computed(() => dayOptions.value.filter(day => day.rank < 3))
const otherDays = computed(() => dayOptions.value.filter(day => day.rank === 3))
function startQuickAdd(place: Place) {
  if (readOnly.value) return
  if (addingId.value === place.id) { closeQuickAdd(); return }
  addingId.value = place.id
  addDayId.value = suggestedDays.value[0]?.id ?? ''
  addTime.value = ''
  addedMeal.value = null
}
function closeQuickAdd() {
  addingId.value = ''
  addDayId.value = ''
  addTime.value = ''
}
function quickAddMeal(place: Place) {
  if (readOnly.value || addingId.value !== place.id) return
  const index = store.dayIndexById(addDayId.value)
  const day = store.days[index]
  if (!day) return
  store.addItem(index, { title: place.name, time: addTime.value, kind: 'dining', state: 'idea', anchor: 'plan', parkId: restaurantParkId(place) })
  addedMeal.value = { placeId: place.id, dayId: day.id, label: dowDayMon(parseISO(day.date)) }
  closeQuickAdd()
}
const locationGroups = computed(() => restaurantLocationGroups(resort.value))
watch(resort, () => { location.value = '' })
watch([query, category, resort, location, price, selectedOnly, sort], () => { limit.value = 30 })
const preferences = computed(() => store.restaurantPreferences ?? [])
const results = computed(() => restaurantWishlist(preferences.value, { query:query.value, category:category.value, resort:resort.value, location:location.value, price:price.value, selectedOnly:selectedOnly.value, sort:sort.value }))
const plannedIds = computed(() => new Set(store.days.flatMap(d => d.items.filter(i => i.kind === 'dining').map(i => findPlace('restaurant', i.title)?.id).filter(Boolean))))
const mustCount = computed(() => preferences.value.filter(p => p.priority === 'must').length)
function changePriority(placeId:string, value:string) {
  if (readOnly.value) return
  if (value === 'must' || value === 'want' || value === 'maybe' || value === 'saved') store.setRestaurantPriority(placeId, value as RestaurantPriority)
  else store.setRestaurantPriority(placeId, null)
}
onMounted(() => { if (!store.hasTrip) navigateTo('/new', { replace: true }) })
</script>

<template>
  <div class="screen wishlist-page">
    <ClientOnly>
      <template v-if="store.hasTrip">
        <header class="wishlist-head"><h1>Restaurant wishlist</h1><p>{{ store.displayName }} · {{ preferences.length }} saved · {{ mustCount }} must visit</p><TripNav active="restaurants" /></header>
        <div class="scroll wishlist-body">
          <div class="wishlist-tabs">
            <button type="button" :class="{active:!selectedOnly}" @click="selectedOnly=false">All restaurants</button>
            <button type="button" :class="{active:selectedOnly}" @click="selectedOnly=true">My wishlist ({{ preferences.length }})</button>
          </div>
          <div class="wishlist-filters">
            <label class="wishlist-search">
              <input v-model="query" class="input wishlist-search__input" placeholder="Type to filter restaurants..." aria-label="Type to filter restaurants by name or location" type="search" />
            </label>
            <label class="field"><span>Resort</span><select v-model="resort" class="input input--sm"><option value="">All resorts</option><option value="disney">Disney</option><option value="universal">Universal</option></select></label>
            <label class="field"><span>Location</span><select v-model="location" class="input input--sm"><option value="">All locations</option><optgroup v-for="group in locationGroups" :key="group.label" :label="group.label"><option v-for="option in group.options" :key="option.id" :value="option.id">{{ option.name }}</option></optgroup></select></label>
            <label class="field"><span>Dining type</span><select v-model="category" class="input input--sm"><option value="">All types</option><option>Quick service</option><option>Table service</option><option>Lounge / snacks</option></select></label>
            <label class="field"><span>Price per adult (USD)</span><select v-model="price" class="input input--sm"><option value="">Any price</option><option value="1">$ · up to $15</option><option value="2">$$ · $15–35</option><option value="3">$$$ · $35–60</option><option value="4">$$$$ · $60+</option></select></label>
            <label class="field"><span>Sort by</span><select v-model="sort" class="input input--sm"><option value="priority">My priority</option><option value="name">Name</option><option value="category">Dining type</option><option value="location">Location</option><option value="cost">Cost (low to high)</option></select></label>
          </div>
          <p class="wishlist-count">{{ results.length }} restaurants <span>· Estimated price bands</span></p>
          <div v-if="!results.length" class="wishlist-empty">{{ selectedOnly ? 'No saved restaurants match. Browse all restaurants to build your wishlist.' : 'No restaurants match these filters.' }}</div>
          <article v-for="{place,priority} in results.slice(0,limit)" :key="place.id" class="wish-row" :class="priority ? 'wish-row--'+priority : ''">
            <div class="wish-row__main"><h2>{{ place.name }}</h2><p>{{ place.location }} · {{ place.category }}</p><p>{{ place.price }}</p><a :href="place.url" target="_blank" rel="noopener noreferrer">{{ place.linkLabel }} ↗</a><span v-if="plannedIds.has(place.id)" class="wish-row__planned">Already in plan</span></div>
            <div v-if="!readOnly" class="wish-row__priority">
              <button v-if="!priority" type="button" class="wish-row__save" :aria-label="'Save '+place.name+' to wishlist'" @click="changePriority(place.id, 'saved')">+ Save</button>
              <label v-else class="field"><span>Saved · Priority (optional)</span><select :value="priority" class="input input--sm" :aria-label="'Priority for '+place.name" @change="changePriority(place.id, ($event.target as HTMLSelectElement).value)"><option value="saved">No priority</option><option value="must">Must visit</option><option value="want">Would like</option><option value="maybe">Maybe</option><option value="">Remove from wishlist</option></select></label>
              <button type="button" class="wish-row__add" :aria-expanded="addingId === place.id" :aria-label="'Add '+place.name+' to plan'" @click="startQuickAdd(place)">{{ addingId === place.id ? 'Cancel' : '+ Add to plan' }}</button>
            </div>
            <span v-else-if="priority" class="wish-row__priority">{{ PRIORITY_LABELS[priority] }}</span>
            <form v-if="!readOnly && addingId === place.id" class="quick-add" @submit.prevent="quickAddMeal(place)">
              <strong>Add {{ place.name }} to your plan</strong>
              <label class="field"><span>Trip day</span>
                <select v-model="addDayId" class="input" required>
                  <option value="" disabled>Choose a day</option>
                  <optgroup v-if="suggestedDays.length" label="At or near this restaurant">
                    <option v-for="day in suggestedDays" :key="day.id" :value="day.id">{{ day.label }}</option>
                  </optgroup>
                  <optgroup v-if="otherDays.length" label="Other trip days">
                    <option v-for="day in otherDays" :key="day.id" :value="day.id">{{ day.label }}</option>
                  </optgroup>
                </select>
              </label>
              <label class="field"><span>Time (optional)</span><input v-model="addTime" class="input" type="time" /></label>
              <div class="quick-add__actions">
                <button type="button" @click="closeQuickAdd">Cancel</button>
                <button type="submit" class="wish-row__add" :disabled="!addDayId">Add meal</button>
              </div>
            </form>
            <p v-if="addedMeal?.placeId === place.id" class="quick-add__success" role="status">Added to {{ addedMeal.label }}. <NuxtLink :to="{path:'/plan', query:{day:addedMeal.dayId}}">View day →</NuxtLink></p>
          </article>
          <button v-if="limit < results.length" type="button" class="wishlist-more" @click="limit+=30">Show more restaurants</button>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.wishlist-page { background:var(--sand); }
.wishlist-head { flex:none; padding:12px 18px; background:var(--paper); border-bottom:1px solid var(--warm-rule); }
.wishlist-head h1 { font:700 23px var(--font-display); color:var(--text); }
.wishlist-head p { margin-top:3px; color:var(--text-muted); font-size:12px; }
.wishlist-body { padding:14px 14px 90px; }
.wishlist-tabs { display:flex; gap:7px; margin-bottom:12px; }
.wishlist-tabs button { padding:8px 12px; background:white; border:1px solid var(--warm-border); color:var(--text-muted); border-radius:var(--r-pill); font-size:12px; font-weight:700; }
.wishlist-tabs .active { color:white; background:var(--c-navy); border-color:var(--c-navy); }
.wishlist-filters { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; background:white; padding:12px; border:1px solid var(--warm-border); border-radius:14px; }
.wishlist-filters > * { min-width:0; }
.wishlist-filters select { width:100%; min-width:0; }
.wishlist-search { grid-column:1/-1; position:relative; display:flex; align-items:center; color:var(--c-navy); margin-bottom:4px; }
.wishlist-search .wishlist-search__input { width:100%; min-width:0; box-sizing:border-box; min-height:48px; padding:12px 14px; font-size:16px; background:var(--paper); border:1.5px solid var(--c-navy); border-radius:10px; }
.wishlist-search .wishlist-search__input:focus { outline:2px solid var(--c-navy); outline-offset:2px; }
.wishlist-count { font-size:12px; font-weight:700; margin:14px 0 8px; color:var(--text); }
.wishlist-count span { color:var(--text-muted); font-weight:400; }
.wish-row { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:12px; border:1px solid var(--warm-border); border-radius:13px; padding:13px; background:white; margin-bottom:8px; }
.wish-row--must { border-left:4px solid #c48d1e; }
.wish-row--want { border-left:4px solid var(--c-navy); }
.wish-row--maybe { border-left:4px solid #a4a7af; }
.wish-row__main { min-width:0; flex:1; display:grid; gap:4px; }
.wish-row h2 { font-size:14px; overflow-wrap:anywhere; }
.wish-row p { font-size:12px; color:var(--text-muted); overflow-wrap:anywhere; }
.wish-row a { font-size:12px; font-weight:700; color:var(--c-navy); justify-self:start; }
.wish-row__planned { font-size:11px; color:#256749; font-weight:700; }
.wish-row__priority { flex:none; width:126px; max-width:45%; font-size:12px; color:var(--text-muted); display:grid; gap:7px; }
.wish-row__save, .wish-row__add { border-radius:8px; padding:9px 10px; font-size:12px; font-weight:700; min-height:40px; }
.wish-row__save { border:1px solid var(--c-navy); color:var(--c-navy); background:white; }
.wish-row__add { background:var(--c-navy); color:white; }
.wish-row__add:disabled { opacity:.5; }
.quick-add { flex:0 0 100%; min-width:0; display:grid; gap:10px; border-top:1px solid var(--warm-rule); padding-top:12px; }
.quick-add strong { font-size:14px; }
.quick-add .field, .quick-add .input { min-width:0; width:100%; }
.quick-add__actions { display:flex; justify-content:flex-end; gap:8px; }
.quick-add__actions button { padding:10px 14px; border-radius:8px; font-size:13px; font-weight:700; }
.quick-add__actions button:not(.wish-row__add) { background:#eef0f4; color:var(--text-muted); }
.wish-row .quick-add__success { flex:0 0 100%; color:#256749; font-weight:700; }

.wish-row__priority select { width:100%; }
.wishlist-empty { border:1px solid var(--warm-border); border-radius:13px; background:white; padding:16px; color:var(--text-muted); font-size:13px; }
.wishlist-more { width:100%; background:var(--c-navy); color:white; border-radius:10px; padding:12px; font-weight:700; font-size:13px; }
@media (min-width:700px) { .wishlist-filters { grid-template-columns:repeat(3,minmax(0,1fr)); } }
</style>
