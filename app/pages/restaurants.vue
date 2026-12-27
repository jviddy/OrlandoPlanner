<script setup lang="ts">
import { RESTAURANTS, findPlace } from '~/data/places'
import { restaurantWishlist, PRIORITY_LABELS, type RestaurantSort } from '~/data/diningPlanner'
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
const locations = computed(() => [...new Map(RESTAURANTS.filter(p => !resort.value || p.resort === resort.value).map(p => [p.locationId,p.location])).entries()].sort((a,b) => a[1].localeCompare(b[1])))
watch(resort, () => { location.value = '' })
watch([query, category, resort, location, price, selectedOnly, sort], () => { limit.value = 30 })
const preferences = computed(() => store.restaurantPreferences ?? [])
const results = computed(() => restaurantWishlist(preferences.value, { query:query.value, category:category.value, resort:resort.value, location:location.value, price:price.value, selectedOnly:selectedOnly.value, sort:sort.value }))
const plannedIds = computed(() => new Set(store.days.flatMap(d => d.items.filter(i => i.kind === 'dining').map(i => findPlace('restaurant', i.title)?.id).filter(Boolean))))
const mustCount = computed(() => preferences.value.filter(p => p.priority === 'must').length)
function changePriority(placeId:string, value:string) {
  if (readOnly.value) return
  if (value === 'must' || value === 'want' || value === 'maybe') store.setRestaurantPriority(placeId, value as RestaurantPriority)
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
            <label class="field wishlist-search"><span>Search</span><input v-model="query" class="input input--sm" placeholder="Restaurant or location" type="search" /></label>
            <label class="field"><span>Resort</span><select v-model="resort" class="input input--sm"><option value="">All resorts</option><option value="disney">Disney</option><option value="universal">Universal</option></select></label>
            <label class="field"><span>Location</span><select v-model="location" class="input input--sm"><option value="">All locations</option><option v-for="[id,name] in locations" :key="id" :value="id">{{ name }}</option></select></label>
            <label class="field"><span>Dining type</span><select v-model="category" class="input input--sm"><option value="">All types</option><option>Quick service</option><option>Table service</option><option>Lounge / snacks</option></select></label>
            <label class="field"><span>Price per adult (USD)</span><select v-model="price" class="input input--sm"><option value="">Any price</option><option value="1">$ · up to $15</option><option value="2">$$ · $15–35</option><option value="3">$$$ · $35–60</option><option value="4">$$$$ · $60+</option></select></label>
            <label class="field"><span>Sort by</span><select v-model="sort" class="input input--sm"><option value="priority">My priority</option><option value="name">Name</option><option value="category">Dining type</option><option value="location">Location</option><option value="cost">Cost (low to high)</option></select></label>
          </div>
          <p class="wishlist-count">{{ results.length }} restaurants <span>· Estimated price bands</span></p>
          <div v-if="!results.length" class="wishlist-empty">{{ selectedOnly ? 'No saved restaurants match. Browse all restaurants to build your wishlist.' : 'No restaurants match these filters.' }}</div>
          <article v-for="{place,priority} in results.slice(0,limit)" :key="place.id" class="wish-row" :class="priority ? 'wish-row--'+priority : ''">
            <div class="wish-row__main"><h2>{{ place.name }}</h2><p>{{ place.location }} · {{ place.category }}</p><p>{{ place.price }}</p><a :href="place.url" target="_blank" rel="noopener noreferrer">{{ place.linkLabel }} ↗</a><span v-if="plannedIds.has(place.id)" class="wish-row__planned">Already in plan</span></div>
            <label v-if="!readOnly" class="field wish-row__priority"><span>Priority</span><select :value="priority || ''" class="input input--sm" :aria-label="'Priority for '+place.name" @change="changePriority(place.id, ($event.target as HTMLSelectElement).value)"><option value="">Not saved</option><option value="must">Must visit</option><option value="want">Would like</option><option value="maybe">Maybe</option></select></label>
            <span v-else-if="priority" class="wish-row__priority">{{ PRIORITY_LABELS[priority] }}</span>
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
.wishlist-search { grid-column:1/-1; }
.wishlist-count { font-size:12px; font-weight:700; margin:14px 0 8px; color:var(--text); }
.wishlist-count span { color:var(--text-muted); font-weight:400; }
.wish-row { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; border:1px solid var(--warm-border); border-radius:13px; padding:13px; background:white; margin-bottom:8px; }
.wish-row--must { border-left:4px solid #c48d1e; }
.wish-row--want { border-left:4px solid var(--c-navy); }
.wish-row--maybe { border-left:4px solid #a4a7af; }
.wish-row__main { min-width:0; flex:1; display:grid; gap:4px; }
.wish-row h2 { font-size:14px; overflow-wrap:anywhere; }
.wish-row p { font-size:12px; color:var(--text-muted); overflow-wrap:anywhere; }
.wish-row a { font-size:12px; font-weight:700; color:var(--c-navy); justify-self:start; }
.wish-row__planned { font-size:11px; color:#256749; font-weight:700; }
.wish-row__priority { flex:none; max-width:42%; font-size:12px; color:var(--text-muted); }
.wish-row__priority select { width:100%; }
.wishlist-empty { border:1px solid var(--warm-border); border-radius:13px; background:white; padding:16px; color:var(--text-muted); font-size:13px; }
.wishlist-more { width:100%; background:var(--c-navy); color:white; border-radius:10px; padding:12px; font-weight:700; font-size:13px; }
@media (min-width:700px) { .wishlist-filters { grid-template-columns:repeat(3,minmax(0,1fr)); } .wishlist-search { grid-column:auto; } }
</style>
