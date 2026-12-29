<script setup lang="ts">
import { useServerTrip } from '~/composables/useServerTrip'

const store = useTripStore()
const { dayCell } = useDayCell()
const { meta, isServerBacked } = useServerTrip()
const readOnly = computed(() => isServerBacked(store.tripId) && !meta.value?.canEdit)

const DOW_FROM_SUNDAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
/**
 * The letters across the top of each week row. For the two calendar-aligned
 * modes this is just the fixed order; for `tripDay1` there's no padding at
 * all (see the store's `weeks` getter), so every row advances in exact
 * multiples of 7 days and column 0 always lands back on the trip's own
 * start weekday — so a fixed, anchored header still works.
 */
const colDow = computed(() => {
  if (store.weekStart === 'sunday') return DOW_FROM_SUNDAY
  if (store.weekStart === 'monday') return [...DOW_FROM_SUNDAY.slice(1), DOW_FROM_SUNDAY[0]!]
  const anchor = store.firstDate ? store.firstDate.getUTCDay() : 0
  return Array.from({ length: 7 }, (_, i) => DOW_FROM_SUNDAY[(anchor + i) % 7]!)
})

const popIndex = ref<number | null>(null)
watch(
  () => store.justSet,
  (i) => {
    if (i === null) return
    popIndex.value = i
    window.setTimeout(() => {
      popIndex.value = null
      store.clearJustSet()
    }, 360)
  },
)

function openDay(index: number) {
  store.selectDay(index)
  navigateTo({ path: '/plan', query: { day: store.days[index]!.id } })
}

</script>

<template>
  <div class="weeks">
    <section v-for="(week, wi) in store.weeks" :key="wi" class="week">
      <header class="week__head">
        <span class="week__label">{{ week.label }}</span>
        <span class="week__range">{{ week.range }}</span>
      </header>
      <div class="week__grid">
        <template v-for="(cell, ci) in week.cells" :key="ci">
          <div v-if="cell === null" class="cell cell--blank" aria-hidden="true">
            <span class="cell__dow">{{ colDow[ci] }}</span>
          </div>
          <div v-else class="cell-wrap">
          <button
            type="button"
            class="cell"
            :aria-label="readOnly ? `Day ${cell + 1} details` : `Choose headline activities for day ${cell + 1}, ${dayCell(cell).short || 'not set'}`"
            @click="readOnly ? openDay(cell) : store.openSheet(cell)"
          >
            <span class="cell__dow">{{ colDow[ci] }} {{ dayCell(cell).dateNumber }}</span>
            <DayCircle
              :class="{ 'anim-pop': popIndex === cell }"
              :park-id="dayCell(cell).parkId"
              :second-park-id="dayCell(cell).secondParkId"
              :third-park-id="dayCell(cell).thirdParkId"
              :size="40"
            />
            <span class="cell__short">{{ dayCell(cell).short }}</span>
            <span class="cell__items">
              <span
                v-for="(it, ii) in dayCell(cell).items"
                :key="ii"
                class="cell__item"
                :title="it.title"
                :style="{ color: it.color }"
              >
                {{ it.label }}
              </span>
              <span v-if="dayCell(cell).more" class="cell__more">{{
                dayCell(cell).more
              }}</span>
            </span>
            <span class="cell__hotel" :title="dayCell(cell).hotel">
              {{ dayCell(cell).hotel }}
            </span>
          </button>
          <button v-if="!readOnly" class="day-details" type="button" :aria-label="`Day ${cell + 1} details`" @click="openDay(cell)">Details</button>
          <div v-if="store.days[cell]?.note.trim()" class="cell-note"><DayNotes :day-id="store.days[cell]!.id" :read-only="readOnly" icon-only /></div>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.weeks {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.week__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 4px 7px;
}
.week__label {
  font: 700 12px var(--font-ui);
  letter-spacing: 0.05em;
  color: var(--text-muted);
}
.week__range {
  font-size: 11.5px;
  color: var(--text-dim);
}
.week__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  background: #fff;
  border: 1px solid var(--warm-border);
  border-radius: var(--r-card);
  padding: 11px 5px 10px;
  box-shadow: var(--sh-week);
}
/* Share the label, three booking slots and footer rows across all seven days. */
.cell-wrap, .cell-wrap .cell, .cell__items {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: subgrid;
  justify-items: center;
  min-width: 0;
  width: 100%;
}
.cell-wrap, .cell--blank { grid-row: 1 / span 9; }
.cell-wrap .cell {
  grid-row: 1 / span 7;
  appearance: none;
  align-items: start;
  padding: 0;
  border-radius: 12px;
}
.cell__items { grid-row: 4 / span 3; align-items: start; }
.cell__hotel { grid-row: 7; }
.cell-note { grid-row: 9; line-height: 0; }
.cell-note :deep(.note-trigger) { min-height: 24px; width: 24px; padding: 2px; }
.cell-note :deep(.note-trigger svg) { width: 13px; height: 13px; }
.cell :deep(.circle) { max-width: 100%; max-height: calc((100vw - 48px) / 7); }
.cell--blank {
  opacity: 0;
  pointer-events: none;
}
.cell:active :deep(.circle) {
  transform: scale(0.9);
}
.cell :deep(.circle) {
  transition: transform 0.08s ease;
}
.cell__dow {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--text-dim);
  letter-spacing: 0.03em;
}
.cell__short {
  font-size: 9px;
  font-weight: 600;
  color: var(--text-muted);
  line-height: 1.15;
  text-align: center;
  overflow: hidden;
  width: 100%;
  text-overflow: ellipsis;
}
.cell__short, .cell__item {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
  white-space: normal;
}
.cell__item {
  max-width: 100%;
  font-size: 7.5px;
  font-weight: 700;
  line-height: 1.15;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}
.cell__more {
  font-size: 8px;
  font-weight: 700;
  color: var(--text-dim);
  line-height: 1;
}
.cell__hotel {
  font-size: 8px;
  font-weight: 600;
  color: var(--text-dim);
  line-height: 1.1;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
  margin-top: 1px;
}
.day-details {
  letter-spacing: -0.02em;
  font-size: clamp(9px, 2.6vw, 11px);
  grid-row: 8;
  color: var(--c-navy);
  font-weight: 700;
  min-height: 28px;
  width: 100%;
  max-width: 56px;
  border-radius: 7px;
  background: #f2f6fc;
}
@media(min-width:760px) {
  .cell__short { font-size: 11px; }
  .cell__item, .cell__hotel { font-size: 10px; }
  .week__grid { column-gap: 8px; padding: 12px; }
}
</style>
