<script setup lang="ts">
import { DISNEY_DESTINATIONS, TRANSPORT_SOURCES, destinationName, travelBetween } from '~/data/disneyTransport'
useHead({title:'Disney travel matrix · Orlando Planner'})
const params=useRoute().query
const initial=(id:unknown,fallback:string)=>typeof id==='string' && DISNEY_DESTINATIONS.some(d=>d.id===id) ? id : fallback
const from=ref(initial(params.from,'mk'))
const to=ref(initial(params.to,'ep'))
const query=ref('')
const destinations=DISNEY_DESTINATIONS
const groups=[...new Set(destinations.map(d=>d.group))]
const route=computed(()=>travelBetween(from.value,to.value))
const matrix=computed(()=>destinations.filter(d=>d.id!==from.value && (!query.value.trim() ? d.group==='Parks and districts' : d.name.toLocaleLowerCase().includes(query.value.toLocaleLowerCase().trim()))).map(d=>({ ...d, route:travelBetween(from.value,d.id) })))
function swap(){const previous=from.value;from.value=to.value;to.value=previous}
</script>
<template>
  <div class="screen transport">
    <header class="transport-head">
      <NuxtLink to="/" class="linkback">← Planner</NuxtLink>
      <h1>Disney travel matrix</h1>
      <p>Compare connections between parks, hotels, dining and other Disney destinations.</p>
    </header>
    <section class="transport-card">
      <label class="field"><span>From</span><select v-model="from" class="input"><optgroup v-for="group in groups" :key="group" :label="group"><option v-for="d in destinations.filter(x=>x.group===group)" :key="d.id" :value="d.id">{{ d.name }}</option></optgroup></select></label>
      <button class="swap" type="button" aria-label="Swap destinations" @click="swap">⇅ Swap</button>
      <label class="field"><span>To</span><select v-model="to" class="input"><optgroup v-for="group in groups" :key="group" :label="group"><option v-for="d in destinations.filter(x=>x.group===group)" :key="d.id" :value="d.id">{{ d.name }}</option></optgroup></select></label>
      <div v-if="route" class="route" aria-live="polite">
        <h2>{{ route.max ? route.min+'–'+route.max+' min' : 'Same destination' }}</h2>
        <p v-if="route.legs.length">Estimated complimentary transport, including typical waits</p>
        <ol v-if="route.legs.length">
          <li v-for="(leg,i) in route.legs" :key="i"><strong>{{ leg.mode }} · {{ leg.min }}–{{ leg.max }} min</strong><span>{{ destinationName(leg.from) }} → {{ destinationName(leg.to) }}</span><small v-if="leg.note">{{ leg.note }}</small></li>
        </ol>
      </div>
      <div v-else class="route" role="status"><h2>No confirmed complimentary route</h2><p>Check My Disney Experience or consider a taxi/rideshare. Some partner hotels use private shuttles.</p></div>
      <p class="transport-note">Not live journey times. Routes, opening hours, security, park admission, weather and resort access rules may change the journey. Allow extra time before reservations.</p>
    </section>
    <section class="transport-card">
      <h2>Travel times from {{ destinationName(from) }}</h2>
      <label class="field"><span>Filter destinations (parks shown by default)</span><input v-model="query" class="input" type="search" placeholder="Search hotel, restaurant or park" /></label>
      <button v-for="d in matrix" :key="d.id" type="button" class="matrix-row" @click="to=d.id"><span>{{ d.name }}</span><strong>{{ d.route ? d.route.min+'–'+d.route.max+' min' : 'Check route' }}</strong></button>
      <p v-if="!matrix.length">No matching destinations.</p>
    </section>
    <section class="transport-card transport-sources"><h2>Check current services</h2><a v-for="source in TRANSPORT_SOURCES" :key="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }} ↗</a></section>
  </div>
</template>
<style scoped>
.transport { padding:18px 16px 28px; gap:14px; background:var(--sand); }
.transport-head { display:grid; gap:7px; }
.transport-head h1 { font-size:25px; }
.transport-head p,.transport-note,.route p { color:var(--text-muted); font-size:12px; }
.transport-card { display:grid; gap:10px; background:#fff; border:1px solid var(--warm-border); padding:14px; border-radius:var(--r-card); }
.transport-card h2 { font-size:17px; }
.transport-card .field { min-width:0; }
.transport-card select { min-width:0; text-overflow:ellipsis; }
.swap { justify-self:end; color:var(--c-navy); font-size:12px; font-weight:700; }
.route { display:grid; gap:7px; padding:12px; background:var(--paper); border-radius:12px; }
.route h2 { font-size:22px; color:var(--c-navy); }
.route ol { display:grid; gap:9px; padding-left:20px; font-size:13px; }
.route li strong,.route li span,.route li small { display:block; }
.route li small { color:var(--text-muted); font-size:11px; }
.matrix-row { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 0; border-bottom:1px solid var(--warm-rule); text-align:left; font-size:12px; }
.matrix-row strong { flex:none; color:var(--c-navy); }
.transport-sources a { font-size:12px; font-weight:600; }
</style>
