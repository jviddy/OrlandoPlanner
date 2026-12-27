<script setup lang="ts">
import { creditSummary, DINING_PLANS, validDiningPlan } from '~/data/diningCredits'
import type { DiningPlanType } from '~/types/trip'

const props = defineProps<{ readOnly: boolean }>()
const store = useTripStore()
const editing = ref(false)
const type = ref<DiningPlanType | 'none'>('none')
const nights = ref(1)
const guests = ref(1)
const summary = computed(() => store.diningPlan ? creditSummary(store.diningPlan, store.days) : [])
const canSave = computed(() => type.value === 'none' || validDiningPlan(nights.value, guests.value))
function begin() {
  if (props.readOnly) return
  type.value = store.diningPlan?.type ?? 'table-service'
  nights.value = store.diningPlan?.nights ?? Math.max(1, store.days.length - 1)
  guests.value = store.diningPlan?.guests ?? Math.max(1, store.partySize ?? 1)
  editing.value = true
}
function save() {
  if (props.readOnly || !canSave.value) return
  store.diningPlan = type.value === 'none' ? null : { type: type.value, nights: nights.value, guests: guests.value }
  editing.value = false
}
watch(() => store.tripId, () => { editing.value = false })
</script>

<template>
  <section v-if="store.diningPlan || !readOnly" class="ddp">
    <header class="ddp__head">
      <div><h2>Disney Dining Plan</h2><p v-if="store.diningPlan">{{ DINING_PLANS[store.diningPlan.type].label }} · {{ store.diningPlan.nights }} nights · {{ store.diningPlan.guests }} guests</p></div>
      <button v-if="!readOnly && !editing" type="button" class="ddp__primary" @click="begin">{{ store.diningPlan ? 'Edit plan' : 'Set up' }}</button>
    </header>
    <form v-if="editing && !readOnly" class="ddp__form" @submit.prevent="save">
      <label class="field"><span>Dining plan</span><select v-model="type" class="input">
        <option value="none">No dining plan</option>
        <option v-for="(plan, key) in DINING_PLANS" :key="key" :value="key">{{ plan.label }}</option>
      </select></label>
      <div v-if="type !== 'none'" class="ddp__fields">
        <label class="field"><span>Disney package nights</span><input v-model.number="nights" class="input" type="number" min="1" max="60" step="1" required /></label>
        <label class="field"><span>Guests aged 3+</span><input v-model.number="guests" class="input" type="number" min="1" max="100" step="1" required /></label>
      </div>
      <p v-if="type !== 'none'" class="ddp__hint">Use only the nights and guests covered by your dining package. Credits are calculated as a party total; actual entitlements belong to individual guests.</p>
      <div class="ddp__actions"><button type="button" @click="editing=false">Cancel</button><button type="submit" class="ddp__primary" :disabled="!canSave">Save dining plan</button></div>
    </form>
    <template v-if="store.diningPlan">
      <div class="ddp__table" role="table" aria-label="Dining plan credit balance">
        <div class="ddp__row ddp__row--head" role="row"><span role="columnheader">Credits</span><span role="columnheader">Total</span><span role="columnheader">Planned</span><span role="columnheader">Used</span><span role="columnheader">Left</span></div>
        <div v-for="row in summary" :key="row.kind" class="ddp__row" role="row">
          <strong role="rowheader">{{ row.label }}</strong><span role="cell">{{ row.total }}</span><span role="cell" :class="{ 'ddp__over': row.unallocated < 0 }">{{ row.allocated }}</span><span role="cell">{{ row.redeemed }}</span><strong role="cell" :class="{ 'ddp__over': row.remaining < 0 }">{{ row.remaining }}</strong>
        </div>
      </div>
      <p v-if="summary.some(row => row.unallocated < 0)" class="ddp__warning">Your planned meals exceed your available credits in at least one category. Review the allocations below.</p>
      <p class="ddp__hint">Planned includes meals already used. Left is the unredeemed balance. This is a manual planning estimate, not a live Disney account balance. <a href="https://disneyworld.disney.go.com/dining/plans/" target="_blank" rel="noopener noreferrer">Official plan details ↗</a></p>
    </template>
    <p v-else-if="!editing" class="ddp__hint">Track your prepaid table-service, quick-service and snack credits against planned meals.</p>
  </section>
</template>

<style scoped>
.ddp { display:grid; gap:12px; background:#fff; border:1px solid var(--warm-border); border-radius:13px; padding:14px; margin-bottom:14px; }
.ddp__head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
.ddp__head h2 { color:var(--text); font-size:17px; }
.ddp__head p,.ddp__hint { margin-top:4px; color:var(--text-muted); font-size:12px; line-height:1.4; }
.ddp__hint a { color:var(--c-navy); font-weight:700; }
.ddp__primary { flex:none; background:var(--c-navy); color:white; padding:9px 12px; border-radius:8px; font-size:12px; font-weight:700; }
.ddp__primary:disabled { opacity:.5; }
.ddp__form { display:grid; gap:9px; padding:10px; background:var(--sand); border-radius:10px; }
.ddp__fields { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.ddp__fields > *, .ddp__form .input { min-width:0; width:100%; }
.ddp__actions { display:flex; justify-content:flex-end; gap:8px; align-items:center; font-size:12px; font-weight:700; }
.ddp__actions button { padding:9px; }
.ddp__table { display:grid; gap:1px; }
.ddp__row { display:grid; grid-template-columns:minmax(80px,1.5fr) repeat(4,minmax(34px,1fr)); align-items:center; padding:7px 2px; gap:3px; text-align:right; font-size:13px; border-bottom:1px solid var(--warm-rule); }
.ddp__row > :first-child { text-align:left; }
.ddp__row--head { color:var(--text-muted); font-size:10px; font-weight:700; }
.ddp__over,.ddp__warning { color:var(--warn-ink); font-weight:700; }
.ddp__warning { font-size:12px; }
</style>
