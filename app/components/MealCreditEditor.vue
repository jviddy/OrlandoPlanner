<script setup lang="ts">
import { CREDIT_KEYS, CREDIT_LABELS, emptyCredits, validCreditCount } from '~/data/diningCredits'
import type { DayItem, DiningCredits } from '~/types/trip'
import type { Place } from '~/data/places'
const props = defineProps<{ item: DayItem; dayId: string; place?: Place; readOnly: boolean }>()
const store = useTripStore()
const editing = ref(false)
const draft = ref<DiningCredits>(emptyCredits())
const creditText = computed(() => CREDIT_KEYS.filter(key => (props.item.diningCredits?.[key] ?? 0) > 0)
  .map(key => `${props.item.diningCredits![key]} ${CREDIT_LABELS[key].toLowerCase()}`).join(' · '))
const valid = computed(() => CREDIT_KEYS.every(key => validCreditCount(draft.value[key])))
function begin() {
  if (props.readOnly) return
  draft.value = props.item.diningCredits ? { ...props.item.diningCredits } : emptyCredits()
  editing.value = true
}
function preset(kind: 'quick' | 'table' | 'snack', multiplier = 1) {
  if (!store.diningPlan) return
  draft.value = { ...emptyCredits(), [kind]: store.diningPlan.guests * multiplier, redeemed: draft.value.redeemed }
}
function save(clear = false) {
  if (props.readOnly || !valid.value) return
  const index = store.dayIndexById(props.dayId)
  if (index < 0) return
  const credits = !clear && CREDIT_KEYS.some(key => draft.value[key] > 0) ? { ...draft.value } : null
  // Actual redemptions are historical records on this date, not movable ideas.
  store.updateItem(index, props.item.id, { diningCredits: credits, ...(credits?.redeemed ? { anchor: 'date' as const } : {}) })
  editing.value = false
}
</script>
<template>
  <div v-if="store.diningPlan && (place?.resort !== 'universal' || creditText)" class="meal-credit">
    <div class="meal-credit__head">
      <span v-if="creditText"><strong>{{ item.diningCredits?.redeemed ? 'Used' : 'Planned' }} credits:</strong> {{ creditText }}</span>
      <button v-if="!readOnly && !editing" type="button" @click="begin">{{ creditText ? 'Edit credits' : '+ Track credits' }}</button>
    </div>
    <form v-if="editing && !readOnly" class="meal-credit__form" @submit.prevent="save()">
      <div class="meal-credit__presets">
        <button v-if="place?.category === 'Quick service'" type="button" @click="preset('quick')">Quick service × guests</button>
        <template v-if="place?.category === 'Table service'">
          <button type="button" @click="preset('table')">1 table credit × guests</button>
          <button type="button" @click="preset('table', 2)">2 table credits × guests</button>
        </template>
        <button type="button" @click="preset('snack')">Snack × guests</button>
      </div>
      <div class="meal-credit__fields">
        <label v-for="key in CREDIT_KEYS" :key="key" class="field"><span>{{ CREDIT_LABELS[key] }}</span><input v-model.number="draft[key]" class="input input--sm" type="number" min="0" max="200" step="1" required /></label>
      </div>
      <label class="meal-credit__check"><input v-model="draft.redeemed" type="checkbox" /> Already redeemed</label>
      <p>Enter total credits for everyone eating. Check that the restaurant and meal qualify; some meals use two table-service credits per diner.</p>
      <div class="meal-credit__actions">
        <button v-if="creditText" type="button" class="meal-credit__clear" @click="save(true)">Clear credits</button>
        <button type="button" @click="editing=false">Cancel</button>
        <button type="submit" class="meal-credit__save" :disabled="!valid">Save credits</button>
      </div>
    </form>
  </div>
</template>
<style scoped>
.meal-credit { border-top:1px solid var(--warm-rule); padding-top:8px; font-size:12px; color:var(--text-muted); }
.meal-credit__head { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.meal-credit button { font-weight:700; color:var(--c-navy); padding:6px; border-radius:7px; }
.meal-credit__form { display:grid; gap:9px; margin-top:8px; background:var(--sand); padding:10px; border-radius:9px; }
.meal-credit__presets { display:flex; flex-wrap:wrap; gap:5px; }
.meal-credit__presets button { border:1px solid var(--warm-border); background:white; }
.meal-credit__fields { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
.meal-credit__fields > *, .meal-credit__fields .input { min-width:0; width:100%; }
.meal-credit__check { display:flex; align-items:center; gap:8px; }
.meal-credit__actions { display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap; }
.meal-credit__actions .meal-credit__clear { color:var(--warn-ink); margin-right:auto; }
.meal-credit__actions .meal-credit__save { color:white; background:var(--c-navy); padding:8px 12px; }
.meal-credit__save:disabled { opacity:.5; }
</style>
