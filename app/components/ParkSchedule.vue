<script setup lang="ts">
import ids from '../../shared/parkIds.json'
import { parkEvents } from '~/utils/parkEvents'
import { parkName } from '~/data/parks'

const props = defineProps<{ park: string; date: string }>()
const supported = Object.hasOwn(ids, props.park) && /^202[6-9]-/.test(props.date)
const events = parkEvents(props.park, props.date)
const { data, pending } = useAsyncData('hours-'+props.park+'-'+props.date,
  () => $fetch('/api/park-hours', {query:{park:props.park,date:props.date}}),
  {server:false, immediate:supported, dedupe:'defer'})
</script>

<template>
  <section v-if="supported" class="hours">
    <strong>{{ parkName(park, []) }}</strong>
    <div v-if="pending">Checking park hours…</div>
    <div v-else-if="!data?.regular">{{ data?.offline || !data ? 'Hours unavailable' : 'No regular hours listed yet' }}</div>
    <div v-for="line in data?.lines" :key="line">{{ line }}</div>
    <a v-for="event in events" :key="event.url" :href="event.url" target="_blank" rel="noopener" @click.stop>{{ event.title }} ↗</a>
    <small>Orlando time · <a href="https://themeparks.wiki/" target="_blank" rel="noopener" @click.stop>ThemeParks.wiki</a><template v-if="data?.asOf"> · saved {{ data.asOf }}</template></small>
  </section>
</template>

<style scoped>
.hours { padding:10px 12px; background:#f2f6fc; border-radius:12px; font-size:13px; line-height:1.55; }
.hours > a, small { display:block; margin-top:4px; }
.hours a { color:var(--c-navy); text-decoration:underline; }
.hours small { color:var(--text-muted); }
</style>
