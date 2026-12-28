<script setup lang="ts">
import ids from '../../shared/parkIds.json'
import { parkEvents } from '~/utils/parkEvents'
import { parkName } from '~/data/parks'

const props = defineProps<{ park: string; date: string }>()
const supported = Object.hasOwn(ids, props.park) && /^202[6-9]-/.test(props.date)
const events = parkEvents(props.park, props.date)
const { data, pending } = useAsyncData('hours-'+props.park+'-'+props.date,
  async (): Promise<{ lines: string[]; regular: boolean; offline: boolean; asOf?: string }> => {
    const query = new URLSearchParams({park:props.park, date:props.date})
    const response = await fetch('/api/park-hours?' + query)
    if (!response.ok) throw new Error('Hours unavailable')
    return response.json()
  },
  {server:false, immediate:supported, dedupe:'defer'})
const emit = defineEmits<{ hours: [lines:string[]] }>()
watch(data, value=>emit('hours',value?.lines ?? []),{immediate:true})
</script>

<template>
  <section v-if="supported" class="hours">
    <details><summary>{{ parkName(park) }} · {{ data?.lines.find(line=>line.startsWith('Park hours'))?.split(' · ')[1] || (pending?'Checking…':data?.lines.includes('Closed')?'Closed':'Hours pending') }}</summary>
    <div v-if="pending">Checking park hours…</div>
    <div v-else-if="!data?.regular">{{ data?.offline || !data ? 'Hours unavailable' : 'No regular hours listed yet' }}</div>
    <div v-for="line in data?.lines" :key="line">{{ line }}</div>
    <small>Orlando time · <a href="https://themeparks.wiki/" target="_blank" rel="noopener" @click.stop>ThemeParks.wiki</a><template v-if="data?.asOf"> · saved {{ data.asOf }}</template></small>
    </details>
    <a v-for="event in events" :key="event.url" :href="event.url" target="_blank" rel="noopener" @click.stop>{{ event.title }} ↗</a>
  </section>
</template>

<style scoped>
summary { cursor:pointer;font-weight:650;color:var(--c-navy) }
.hours { padding:7px 10px; background:#f2f6fc; border-radius:12px; font-size:13px; line-height:1.55; }
.hours > a, small { display:block; margin-top:4px; }
.hours a { color:var(--c-navy); text-decoration:underline; }
.hours small { color:var(--text-muted); }
</style>
