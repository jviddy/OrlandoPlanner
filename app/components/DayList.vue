<script setup lang="ts">
import { parseISO, useDates } from '~/composables/useDates'
import { useServerTrip } from '~/composables/useServerTrip'

const store = useTripStore()
const { dayCell } = useDayCell()
const { dow } = useDates()
const { meta, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)

function openDay(index: number) {
  store.selectDay(index)
  navigateTo({ path: '/plan', query: { day: store.days[index]!.id } })
}

function selectDay(index: number) {
  if (readOnly.value) openDay(index)
  else store.openSheet(index)
}
</script>

<template>
  <div class="daylist">
    <div v-for="(day, i) in store.days" :key="day.id" class="drow-wrap">
    <div class="drow">
      <button type="button" class="drow__main" @click="selectDay(i)">
        <span class="drow__date">
          <span class="drow__dow">{{ dow(parseISO(day.date)) }}</span>
          <span class="drow__num">{{ dayCell(i).dateNumber }}</span>
        </span>
        <DayCircle
          :park-id="dayCell(i).parkId"
          :second-park-id="dayCell(i).secondParkId"
          :third-park-id="dayCell(i).thirdParkId"
          :size="36"
        />
        <span class="drow__info">
          <span class="drow__short">{{ dayCell(i).short || 'Not set' }}</span>
          <span v-if="dayCell(i).hotel" class="drow__hotel">{{ dayCell(i).hotel }}</span>
        </span>
        <span v-if="day.items.length" class="drow__count">
          {{ day.items.length }} planned
        </span>
      </button>
      <DayNotes :day-id="day.id" :read-only="readOnly" icon-only />
      <button
        type="button"
        class="drow__open"
        aria-label="Open day in Plan"
        @click="openDay(i)"
      >
        <AppIcon name="arrowLeft" :size="14" />
      </button>
    </div>
    <p v-if="day.note.trim()" class="drow__note"><AppIcon name="note" :size="15" /> <span>{{ day.note }}</span></p>
    </div>
  </div>
</template>

<style scoped>
.daylist {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.drow-wrap { min-width:0; }
.drow__note { display:none; }
@media (min-width:700px) {
  .drow__note { display:flex; gap:8px; align-items:flex-start; padding:9px 13px; background:#fff8e5; border-radius:10px; margin-top:4px; color:var(--text-muted); font-size:12px; white-space:pre-wrap; overflow-wrap:anywhere; }
  .drow__note svg { flex:none; color:var(--c-navy); }
  .drow__note span { min-width:0; }
}
.drow {
  display: flex;
  align-items: stretch;
  gap: 4px;
}
.drow__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  border: 1px solid var(--warm-border);
  border-radius: var(--r-row);
  padding: 10px 13px;
  text-align: left;
}
.drow__date {
  flex: none;
  width: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.drow__dow {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--text-dim);
  letter-spacing: 0.03em;
}
.drow__num {
  font: 700 15px var(--font-display);
  color: var(--text);
}
.drow__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.drow__short {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.drow__hotel {
  font-size: 11.5px;
  color: var(--text-faint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 1px;
}
.drow__count {
  flex: none;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-faint);
}
.drow__open {
  flex: none;
  width: 38px;
  display: grid;
  place-items: center;
  background: #fff;
  border: 1px solid var(--warm-border);
  border-radius: var(--r-row);
  color: var(--text-faint);
}
.drow__open :deep(svg) {
  transform: scaleX(-1);
}
</style>
