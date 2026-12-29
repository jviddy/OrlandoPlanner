<script setup lang="ts">
const props = defineProps<{ active: 'overview' | 'plan' | 'meals' | 'restaurants' | 'attractions' | 'bookings' }>()
const store = useTripStore()

const planTo = computed(() => {
  const day = store.days[store.selectedDay ?? 0] ?? store.days[0]
  return day ? { path: '/plan', query: { day: day.id } } : '/plan'
})
function closeOverview(event: FocusEvent) {
  const menu = event.currentTarget as HTMLDetailsElement
  if (!menu.contains(event.relatedTarget as Node | null)) menu.open = false
}
const views = ['Overview','Itinerary','Meals','Restaurants','Attractions','Bookings']
const choice = computed(()=>props.active==='plan'?'Itinerary':views.find(v=>v.toLowerCase()===props.active))
function go(event:Event) {
  const view = (event.target as HTMLSelectElement).value
  if (view === 'suggest') {
    (event.target as HTMLSelectElement).value = choice.value ?? 'Overview'
    return navigateTo('/templates?reapply=1')
  }
  return navigateTo(view==='Itinerary'?planTo.value:view==='Overview'?'/':'/'+view.toLowerCase())
}
</script>

<template>
  <select class="view-picker" aria-label="Trip pages" :value="choice" @change="go">
    <option v-for="view in views" :key="view" :value="view">{{ view }}</option>
    <option v-if="active === 'overview'" value="suggest">Suggest plans for empty days</option>
  </select>
  <nav class="trip-nav" aria-label="Trip views">
    <details v-if="active === 'overview'" class="overview-menu" @focusout="closeOverview" @keydown.esc="($event.currentTarget as HTMLDetailsElement).open = false">
      <summary class="trip-nav__item trip-nav__item--active">Overview ▾</summary>
      <NuxtLink to="/templates?reapply=1">Suggest plans for empty days</NuxtLink>
    </details>
    <NuxtLink v-else to="/" class="trip-nav__item">
      Overview
    </NuxtLink>
    <NuxtLink :to="planTo" class="trip-nav__item" :class="{ 'trip-nav__item--active': props.active === 'plan' }">
      Itinerary
    </NuxtLink>
    <NuxtLink to="/meals" class="trip-nav__item" :class="{ 'trip-nav__item--active': props.active === 'meals' }">Meals</NuxtLink>
    <NuxtLink to="/restaurants" class="trip-nav__item" :class="{ 'trip-nav__item--active': props.active === 'restaurants' }">Restaurants</NuxtLink>
    <NuxtLink to="/attractions" class="trip-nav__item" :class="{ 'trip-nav__item--active': active === 'attractions' }">Attractions</NuxtLink>
    <NuxtLink to="/bookings" class="trip-nav__item" :class="{ 'trip-nav__item--active': active === 'bookings' }">Bookings</NuxtLink>
  </nav>
</template>

<style scoped>
.overview-menu { position: relative; }
.overview-menu summary { cursor: pointer; list-style: none; }
.overview-menu summary::-webkit-details-marker { display: none; }
.overview-menu a {
  position: absolute;
  top: calc(100% + 4px);
  z-index: 10;
  background: white;
  padding: 12px;
  border-radius: 10px;
  box-shadow: 0 4px 16px #14203024;
  font-size: 13px;
  width: max-content;
}
.trip-nav { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; padding:4px; margin-top:10px; border-radius:16px; background:#eef0f3; }
.trip-nav__item { min-height:34px; display:grid; place-items:center; border-radius:var(--r-pill); color:var(--text-muted); font-size:12px; font-weight:700; }
.trip-nav__item--active { background:#fff; color:var(--c-navy); box-shadow:0 1px 4px rgb(20 29 48 / 10%); }
@media(min-width:700px){.trip-nav{grid-template-columns:repeat(6,minmax(0,1fr))}}
.view-picker {display:none}
@media(max-width:759px){
  .trip-nav{display:none}
  .view-picker{display:block;appearance:auto;background:#eef3fb;color:var(--c-navy);font-weight:700;font-size:14px;border:0;border-radius:10px;padding:8px;max-width:100%;min-height:38px}
}
</style>
