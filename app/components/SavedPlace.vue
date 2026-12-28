<script setup lang="ts">
import { findPlace } from '~/data/places'
import type { PlaceKind } from '~/data/places'
import { shortHotel } from '~/utils/dayTiming'
const label = computed(()=>props.kind==='hotel'?shortHotel(props.name):props.name)
const props=defineProps<{ name:string; kind:PlaceKind }>()
const place=computed(()=>findPlace(props.kind,props.name))
</script>
<template>
  <details v-if="place" class="saved-place" @click.stop @keydown.enter.stop @keydown.space.stop>
    <summary>{{ label }} <span aria-hidden="true">ⓘ</span></summary>
    <PlaceInfo :place="place" />
  </details>
  <span v-else>{{ label }}</span>
</template>
<style scoped>
.saved-place { min-width:0; width:100%; }
.saved-place summary { cursor:pointer; overflow-wrap:anywhere; list-style:none; font-weight:600; color:var(--c-navy); }
.saved-place summary::-webkit-details-marker { display:none; }
.saved-place summary span { font-size:12px; color:var(--text-muted); }
.saved-place[open] summary { margin-bottom:6px; }
</style>
