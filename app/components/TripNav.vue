<script setup lang="ts">
const props = defineProps<{ active: 'overview' | 'plan' | 'meals' | 'restaurants' | 'attractions' | 'bookings' }>()
const store = useTripStore()
const planTo = computed(() => {
  const day = store.days[store.selectedDay ?? 0] ?? store.days[0]
  return day ? { path: '/plan', query: { day: day.id } } : '/plan'
})
const section = computed(()=>props.active==='overview'?'trip':props.active==='plan'||props.active==='meals'?'itinerary':props.active==='bookings'?'todo':'discover')
const tabs = computed(()=>[
  {id:'trip',label:'My trip',to:'/'},
  {id:'itinerary',label:'Itinerary',to:planTo.value},
  {id:'discover',label:'Discover',to:'/attractions'},
  {id:'todo',label:'To do',to:'/bookings'},
])
</script>

<template>
  <div class="trip-nav-anchor">
    <div v-if="section==='trip'" class="section-nav">
      <NuxtLink to="/templates?reapply=1">Suggest plans for empty days</NuxtLink>
    </div>
    <div v-else-if="section==='itinerary'" class="section-nav">
      <NuxtLink :to="planTo" :class="{selected:active==='plan'}" :aria-current="active==='plan'?'page':undefined">Day plans</NuxtLink>
      <NuxtLink to="/meals" :class="{selected:active==='meals'}" :aria-current="active==='meals'?'page':undefined">Meals</NuxtLink>
    </div>
    <div v-else-if="section==='discover'" class="section-nav">
      <NuxtLink to="/attractions" :class="{selected:active==='attractions'}" :aria-current="active==='attractions'?'page':undefined">Attractions</NuxtLink>
      <NuxtLink to="/restaurants" :class="{selected:active==='restaurants'}" :aria-current="active==='restaurants'?'page':undefined">Restaurants</NuxtLink>
    </div>
    <Teleport to="body">
      <nav class="primary-trip-nav" aria-label="Trip sections">
        <NuxtLink v-for="tab in tabs" :key="tab.id" :to="tab.to" :class="{selected:section===tab.id}" :aria-current="section===tab.id?'page':undefined">{{tab.label}}</NuxtLink>
      </nav>
    </Teleport>
  </div>
</template>

<style scoped>
.section-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}
.section-nav a{display:inline-flex;align-items:center;justify-content:center;min-height:32px;padding:4px 10px;border-radius:9px;background:#eef0f3;color:var(--c-navy);font-size:12px;font-weight:650;text-decoration:none}
.section-nav a.selected{background:var(--c-navy);color:#fff}
.primary-trip-nav{position:fixed;z-index:25;left:50%;bottom:0;transform:translateX(-50%);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;width:min(100%,760px);padding:6px 8px calc(6px + env(safe-area-inset-bottom));border:1px solid var(--warm-border);border-radius:14px 14px 0 0;background:var(--paper);box-shadow:0 -4px 18px #15263a12}
.primary-trip-nav a{display:grid;place-items:center;min-height:44px;padding:4px;border-radius:10px;color:var(--text-muted);font-size:13px;font-weight:700;text-decoration:none}
.primary-trip-nav a.selected{background:#e6edf7;color:var(--c-navy)}
.primary-trip-nav a:focus-visible,.section-nav a:focus-visible{outline:2px solid var(--c-navy);outline-offset:2px}
</style>
<style>
.screen:has(.trip-nav-anchor){padding-bottom:calc(58px + env(safe-area-inset-bottom))}
</style>
