<script setup lang="ts">
import type { Place } from '~/data/places'
defineProps<{ place: Place }>()
</script>
<template>
  <div class="place-info">
    <p><strong>{{ place.location }}</strong> · {{ place.category }}</p>
    <p>{{ place.price }}</p>
    <a :href="place.url" target="_blank" rel="noopener noreferrer">{{ place.linkLabel }} ↗</a>
    <a v-if="place.kind==='restaurant' && place.linkLabel!=='Official dining directory'" :href="place.resort==='disney'?'https://disneyworld.disney.go.com/dining/':'https://www.universalorlando.com/web/en/us/things-to-do/dining'" target="_blank" rel="noopener noreferrer">All {{ place.resort==='disney'?'Disney':'Universal' }} dining</a>
    <small>Prices are indicative, in USD. Fixed menu prices checked Dec 2026; other figures are planning bands. Check current prices and opening dates before booking.</small>
  </div>
</template>
<style scoped>
.place-info { display:grid; gap:4px; padding:9px 11px; border:1px solid var(--warm-rule); border-radius:10px; background:var(--paper); color:var(--text-muted); font-size:12px; text-align:left; overflow-wrap:anywhere; }
.place-info a { font-weight:700; color:var(--c-navy); width:fit-content; }
.place-info small { font-size:10.5px; color:var(--text-faint); }
</style>
