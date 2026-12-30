<script setup lang="ts">
import { bookingActions } from '~/utils/bookingWindows'
import TripSetup from './new.vue'
import { toISO, todayUTC, addDays } from '~/composables/useDates'
import { useServerTrip } from '~/composables/useServerTrip'

useHead({ title: 'Orlando Trip Planner' })

const store = useTripStore()

const reminders=computed(()=>bookingActions(store.days,store.hotels,store.startDate,store.endDate).filter(a=>a.kind==='due'||a.date>=toISO(todayUTC())))
const nextAction=computed(()=>reminders.value[0])

const { viewMode } = useViewMode()
const shareSheetRef = ref<{ open: () => void } | null>(null)
const { meta, isServerBacked } = useServerTrip()
const canEditActivities = computed(() => !isServerBacked(store.tripId) || meta.value?.canEdit)
const canEditDetails = computed(() => !isServerBacked(store.tripId) || meta.value?.role === 'owner' || meta.value?.role === 'agent')

function fixAlert(dayIndex: number | undefined) {
  if (dayIndex === undefined) return
  store.selectDay(dayIndex)
  navigateTo({ path: '/plan', query: { day: store.days[dayIndex]!.id } })
}
</script>

<template>
  <div class="screen overview">
    <ClientOnly>
      <template v-if="store.hasTrip">
        <header class="ov-head">
          <div class="ov-head__row">
            <NuxtLink v-if="canEditDetails" to="/edit" class="ov-head__trip">
              <span class="ov-head__name">{{ store.displayName }}</span>
              <span class="ov-head__range">
                {{ store.rangeLabel }}
                <AppIcon name="pencil" :size="11" class="ov-head__pencil" />
              </span>
            </NuxtLink>
            <div v-else class="ov-head__trip">
              <span class="ov-head__name">{{ store.displayName }}</span>
              <span class="ov-head__range">{{ store.rangeLabel }}</span>
            </div>
            <div class="ov-head__actions">
              <ClientOnly>
                <ServerSyncPanel />
              </ClientOnly>
              <button
                type="button"
                class="ov-head__share"
                aria-label="Share this trip"
                @click="shareSheetRef?.open()"
              >
                <AppIcon name="share" :size="16" />
              </button>
              <span class="countdown">
                <span class="countdown__num">{{ store.sleepsToGo }}</span>
                <span class="countdown__label">Sleeps to go</span>
              </span>
            </div>
          </div>
          <CounterRow />
          <TripNav active="overview" />
        </header>

        <ShareSheet ref="shareSheetRef" />

        <div class="scroll ov-body">
          <NuxtLink v-if="nextAction" class="upcoming" to="/bookings">{{nextAction.kind==='opens'?'Booking opens':'Booking deadline'}} · {{nextAction.date}} · {{nextAction.title}} →</NuxtLink>
          <template v-for="a in store.alerts.filter(alert=>alert.id!=='dining-window')" :key="a.id">
            <details v-if="a.id === 'dining-window'" class="ov-alert dining-window">
              <summary>{{ a.title }}</summary>
              <p>{{ a.body }}</p>
            </details>
            <AlertCard v-else
              :tone="a.tone"
              :title="a.title"
              :body="a.body"
              :action-label="a.fixDayIndex !== undefined ? 'Fix' : undefined"
              class="ov-alert"
              @action="fixAlert(a.fixDayIndex)"
            />
          </template>

          <div class="view-toggle">
            <button
              type="button"
              class="view-toggle__btn"
              :class="{ 'view-toggle__btn--on': viewMode === 'grid' }"
              @click="viewMode = 'grid'"
            >
              <AppIcon name="grid" :size="14" /> Grid
            </button>
            <button
              type="button"
              class="view-toggle__btn"
              :class="{ 'view-toggle__btn--on': viewMode === 'list' }"
              @click="viewMode = 'list'"
            >
              <AppIcon name="list" :size="14" /> List
            </button>
          </div>

          <WeekGrid v-if="viewMode === 'grid'" />
          <DayList v-else />

          <div class="hint">
            <AppIcon name="info" :size="15" />
            <span v-if="canEditActivities">Tap a day to choose headline activities. Tap Details to plan the day.</span>
            <span v-else>Tap a day to see its itinerary.</span>
          </div>
        </div>
      </template>

      <!-- Render setup directly so a second route request cannot strand the visitor. -->
      <TripSetup v-else />

      <template #fallback>
        <div class="ov-loading">
          <p role="status">Opening Orlando Planner…</p>
          <p>If the planner doesn’t open, <a href="/">try again</a> or <a href="/new">open trip setup</a>.</p>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.overview {
  background: var(--sand);
}
.ov-loading {
  padding: 32px 20px;
  text-align: center;
  line-height: 1.6;
  color: var(--c-navy);
  flex: 1;
  background: var(--sand);
}

.ov-loading a { text-decoration: underline; }

.ov-head {
  flex: none;
  background: var(--paper);
  padding: 10px 18px 12px;
  border-bottom: 1px solid var(--warm-rule);
}
.ov-head__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.ov-head__trip {
  min-width: 0;
  display: block;
  color: inherit;
}
.ov-head__name {
  display: block;
  font: 700 21px/1.15 var(--font-display);
  letter-spacing: -0.02em;
  color: var(--text);
  overflow-wrap: anywhere;
}
.ov-head__range {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  color: var(--text-faint);
  margin-top: 2px;
}
.ov-head__pencil {
  opacity: 0.7;
}
.dining-window {
  background: var(--remind-bg);
  border: 1px solid var(--remind-border);
  border-radius: 10px;
  padding: 0 10px;
  color: var(--remind-ink);
  font-size: 12px;
}
.dining-window summary { cursor: pointer; font-weight: 600; padding: 8px 0; }
.dining-window p { margin: 0 0 9px; }
@media (max-width: 600px) {
  .ov-head__row { flex-wrap: wrap; gap: 6px; }
  .ov-head__trip { width: 100%; }
  .ov-head__actions { width: 100%; }
  .ov-head__actions .countdown { margin-left: auto; display: flex; gap: 5px; align-items: center; }
  .ov-head__actions .countdown__num { font-size: 15px; }
  .ov-head__actions .countdown__label { margin: 0; }
}

.ov-head__actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ov-head__share {
  flex: none;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f2f4f9;
  color: var(--text-muted);
}
.ov-head__share:active {
  transform: scale(0.94);
}

.countdown {
  flex: none;
  text-align: center;
  background: var(--chip-bg);
  border-radius: var(--r-alert);
  padding: 7px 12px;
  box-shadow: var(--chip-shadow);
}
.countdown__num {
  display: block;
  font: 800 19px/1 var(--font-display);
  letter-spacing: -0.02em;
  color: var(--chip-num);
}
.countdown__label {
  display: block;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--chip-label);
  margin-top: 3px;
}

.ov-body {
  padding: 12px 12px 96px;
}
.ov-alert {
  margin-bottom: 9px;
}
.ov-alert + .weeks {
  margin-top: 3px;
}

.view-toggle {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}
.view-toggle__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: var(--r-pill);
  background: #fff;
  border: 1.5px solid var(--warm-border);
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 600;
}
.view-toggle__btn--on {
  background: var(--c-navy);
  border-color: var(--c-navy);
  color: #fff;
}

.hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--r-input);
  background: var(--hint-strip);
  color: var(--text-muted);
  margin-top: 14px;
}
.hint span {
  font-size: 12px;
  line-height: 1.4;
}
.hint :deep(svg) {
  flex: none;
  color: var(--text-faint);
}
.upcoming{display:block;padding:12px 14px;background:#fff3d9;color:#824d12;font-weight:700;font-size:13px;border-radius:12px;margin-bottom:10px}
</style>
