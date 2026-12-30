<script setup lang="ts">
import { DINING_PLANS, isDiningPlanType, validDiningPlan } from '~/data/diningCredits'
import { diffDays, parseISO } from '~/composables/useDates'
import { useSetupStore } from '~/stores/setup'
import { restaurantParkId, findPlace } from '~/data/places'
import { PARKS } from '~/data/parks'
import { recommendSetup } from '~/utils/setupRecommendation'
import { makeParkScore } from '~/utils/parkScoring'
import { useCrowdPredictions } from '~/composables/useCrowdPredictions'
import { commitSetupToTrip } from '~/utils/setupCommit'
import { useServerTrip } from '~/composables/useServerTrip'

useHead({ title: 'Set up your trip · Orlando Planner' })
const store = useTripStore()
const setup = useSetupStore()
const route = useRoute()
const { clearServerLink, ensureOwnedTripIfSignedIn } = useServerTrip()
const priorities = ['Disney parks', 'Universal parks', 'Rest days', 'Shopping']
const body = ref<HTMLElement>()
watch(() => setup.step, () => body.value?.scrollTo(0, 0), { flush: 'post' })
const mustDoOptions = PARKS.filter((park) => ['mk', 'ep', 'hs', 'ak', 'usf', 'ioa', 'eu', 'sw'].includes(park.id))
const locationOptions = PARKS.filter((park) => !['pool', 'shop', 'rest', 'travel'].includes(park.id))
const datesValid = computed(() => Boolean(setup.startDate && setup.endDate && setup.endDate >= setup.startDate))
const nights = computed(() => datesValid.value ? diffDays(parseISO(setup.endDate), parseISO(setup.startDate)) : 0)
const diningError = computed(() => setup.diningPlan && (!validDiningPlan(setup.diningPlan.nights, setup.diningPlan.guests) || setup.diningPlan.nights > nights.value))
function changePlan(value: string) {
  setup.diningPlan = isDiningPlanType(value)
    ? { type: value, nights: setup.diningPlan?.nights ?? Math.max(1, Math.min(60, nights.value)), guests: setup.diningPlan?.guests ?? 2 }
    : null
}
function dateLabel(date: string) {
  return new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
const recommendation = computed(() => recommendSetup(setup))
const bookings = computed(() => setup.bookings.filter(b => b.title.trim()))
const bookingConflicts = computed(() => bookings.value.some(b => !b.date || b.date < setup.startDate || b.date > setup.endDate))
const ready = computed(() => !!setup.name.trim() && datesValid.value && !diningError.value && !bookingConflicts.value)
function begin() {
  setup.start('self')
  setup.templateId = 'blank'
}
onMounted(async () => {
  if (route.query.dates === 'selected' && datesValid.value) {
    begin()
    await navigateTo('/new', { replace: true })
    return
  }
  if (route.query.fresh === '1') {
    clearServerLink()
    store.resetTrip()
    setup.clear()
    await navigateTo('/new', { replace: true })
    return
  }
  if (store.hasTrip && !setup.step) return navigateTo('/', { replace: true })
  if (setup.step && (!ready.value || setup.mode !== 'self' || setup.templateId !== 'blank')) begin()
})
function updateBookingTitle(booking: typeof setup.bookings[number], value:string) {
  if (findPlace('restaurant',booking.title) && booking.title!==value) booking.parkId=''
  booking.title=value
  const place=findPlace('restaurant',value)
  if (place) booking.parkId=restaurantParkId(place) ?? ''
}
const crowd = useCrowdPredictions()
onMounted(()=>{void crowd.ensureLoaded()})
async function commit(guided: boolean) {
  if (!ready.value) return
  if (store.hasTrip) {
    if (!window.confirm('Starting this trip will replace the current trip on this device. Continue?')) return
    clearServerLink()
  }
  setup.name = setup.name.trim()
  setup.mode = guided ? 'guided' : 'self'
  setup.templateId = 'blank'
  if (guided) await crowd.ensureLoaded()
  const firstDayId = commitSetupToTrip(store, setup, makeParkScore(setup.hotels,setup.startDate,setup.endDate,crowd.prediction))
  if (!firstDayId) return
  setup.clear()
  // Account-backed creation is automatic. Signed-out users simply keep the
  // local copy already written by the repository plugin.
  void ensureOwnedTripIfSignedIn()
  navigateTo('/')
}
</script>

<template>
  <div class="screen setup">
    <ClientOnly>
      <div ref="body" class="scroll setup__body">
        <header class="setup__head">
          <button v-if="setup.step > 0" type="button" class="linkback" @click="setup.step = Math.max(0, setup.step - 1)">← Back</button>
          <p class="eyebrow">New trip</p>
        </header>

        <section v-if="setup.step === 0" class="setup__panel">
          <h1>Have you chosen your dates?</h1>
          <button class="route-card" type="button" @click="begin">
            <strong>I’ve chosen my dates</strong><span>Enter your trip details and any bookings.</span>
          </button>
          <NuxtLink class="route-card route-card--link" to="/when-to-go">
            <strong>Help me choose dates</strong><span>Compare crowd forecasts and find a good time to visit.</span>
          </NuxtLink>
        </section>

        <section v-else-if="setup.step === 1" class="setup__panel setup__panel--wide">
          <h1>Trip details</h1>
          <p>Enter a trip name and dates. You can add bookings later.</p>
          <TripDetailsFields :draft="setup">
            <template #extras>
              <details class="extra">
                <summary>Dining plan <small>{{ setup.diningPlan ? DINING_PLANS[setup.diningPlan.type].label : 'Not set' }}</small></summary>
                <label class="field"><span>Disney dining plan</span>
                  <select class="input" :value="setup.diningPlan?.type ?? ''" @change="changePlan(($event.target as HTMLSelectElement).value)">
                    <option value="">No plan</option>
                    <option v-for="(plan, key) in DINING_PLANS" :key="key" :value="key">{{ plan.label }}</option>
                  </select>
                </label>
                <template v-if="setup.diningPlan">
                  <label class="field"><span>Nights covered</span><input v-model.number="setup.diningPlan.nights" class="input" type="number" min="1" :max="Math.min(60, nights)" /></label>
                  <label class="field"><span>Guests aged 3+</span><input v-model.number="setup.diningPlan.guests" class="input" type="number" min="1" max="100" /></label>
                </template>
              </details>
              <details class="extra">
                <summary>Dining reservations and events <small>{{ bookings.length }} booked</small></summary>
                <div class="anchors-form__head"><div><button type="button" @click="setup.addBooking('dining')">+ Dining</button><button type="button" @click="setup.addBooking('fixed')">+ Event</button></div></div>
            <div v-for="booking in setup.bookings" :key="booking.id" class="anchor-row">
              <PlacePicker v-if="booking.kind === 'dining'" :model-value="booking.title" @update:model-value="updateBookingTitle(booking, $event)" kind="restaurant" placeholder="Restaurant or meal" :park-ids="[booking.parkId]" :stay-names="setup.hotels.map(h=>h.name)" @choose="booking.parkId = restaurantParkId($event) ?? ''" />
              <input v-else v-model="booking.title" class="input" placeholder="Tour or event" />
              <input v-model="booking.date" class="input" type="date" :min="setup.startDate" :max="setup.endDate" />
              <input v-model="booking.time" class="input" type="time" />
              <select v-model="booking.parkId" class="input"><option value="">Location not set</option><option v-for="park in locationOptions" :key="park.id" :value="park.id">{{ park.name }}</option></select>
              <button type="button" title="Remove booking" :aria-label="'Remove ' + (booking.title || 'booking')" @click="setup.removeBooking(booking.id)"><AppIcon name="trash" :size="15" /></button>
            </div>

              </details>
            </template>
          </TripDetailsFields>
          <p v-if="diningError" role="alert" class="setup-error">Check your dining plan. Enter 1 to 100 guests and 1 to 60 nights within your stay.</p>
          <p v-if="bookingConflicts" role="alert" class="setup-error">Choose a date within your trip for each reservation or event.</p>
        </section>

        <section v-else-if="setup.step === 2" class="setup__panel">
          <h1>{{ setup.name }}</h1>
          <dl class="review">
            <div><dt>Dates</dt><dd>{{ dateLabel(setup.startDate) }} to {{ dateLabel(setup.endDate) }} · {{ nights }} nights</dd></div>
            <div v-for="hotel in setup.hotels.filter(h => h.name)" :key="hotel.id"><dt>Hotel</dt><dd>{{ hotel.name }} <span v-if="hotel.startDate && hotel.endDate">· {{ dateLabel(hotel.startDate) }} to {{ dateLabel(hotel.endDate) }}</span></dd></div>
            <div v-for="flight in setup.flights" :key="flight.id"><dt>Flight</dt><dd>{{ [flight.route || [flight.fromCode, flight.toCode].filter(Boolean).join(' → '), flight.date && dateLabel(flight.date), flight.departTime, flight.arriveTime].filter(Boolean).join(' · ') }}</dd></div>
            <div v-if="setup.carHire"><dt>Car hire</dt><dd>{{ setup.carHire }}</dd></div>
            <div v-if="setup.ticketDays.disney || setup.ticketDays.universal || setup.parkHopper"><dt>Park passes</dt><dd>{{ setup.ticketDays.disney }} Disney days · {{ setup.ticketDays.universal }} Universal days {{ setup.parkHopper ? '· Park Hopper' : '' }}</dd></div>
            <div v-if="setup.diningPlan"><dt>Dining plan</dt><dd>{{ DINING_PLANS[setup.diningPlan.type].label }} · {{ setup.diningPlan.nights }} nights · {{ setup.diningPlan.guests }} guests</dd></div>
            <div v-for="b in bookings" :key="b.id"><dt>{{ b.kind === 'dining' ? 'Dining' : 'Event' }}</dt><dd>{{ b.title }} · {{ dateLabel(b.date) }} {{ b.time }} {{ locationOptions.find(p => p.id === b.parkId)?.name }}</dd></div>
          </dl>
          <button class="cta" @click="commit(false)">Start planning</button>
          <button class="route-card" @click="setup.step = 3"><strong>Create a suggested plan</strong><span>Tell us who’s travelling, your pace and your priorities.</span></button>
        </section>

        <section v-else class="setup__panel">
          <h1>How do you like to travel?</h1>
          <label class="field"><span>Party</span><select v-model="setup.party" class="input"><option value="adults">Adults</option><option value="young-family">Family with young children</option><option value="mixed">Mixed ages</option></select></label>
          <label class="field"><span>Preferred pace</span><select v-model="setup.pace" class="input"><option value="relaxed">Relaxed, regular rest</option><option value="balanced">Balanced</option><option value="full">Full park days</option></select></label>
          <label class="field"><span>Thrill level</span><select v-model="setup.thrillLevel" class="input"><option value="low">Low thrill</option><option value="mixed">Mixed</option><option value="high">Thrill focused</option></select></label>
          <label class="field"><span>Heat tolerance</span><select v-model="setup.heatTolerance" class="input"><option value="low">Low, plan extra breaks</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <fieldset><legend>Priorities</legend><div class="chip-row"><button v-for="item in priorities" :key="item" type="button" :class="{ on: setup.priorities.includes(item) }" @click="setup.togglePriority(item)">{{ item }}</button></div></fieldset>
          <fieldset><legend>Must-do parks</legend><div class="chip-row"><button v-for="park in mustDoOptions" :key="park.id" type="button" :class="{ on: setup.mustDoParks.includes(park.id) }" @click="setup.toggleMustDo(park.id)">{{ park.short }}</button></div></fieldset>
          <div class="brief"><strong>{{ recommendation.headline }}</strong><p v-for="reason in recommendation.reasons" :key="reason">{{ reason }}</p></div>
        </section>
      </div>
      <footer v-if="setup.step === 1 || setup.step === 3" class="setup__foot">
        <button v-if="setup.step === 1" class="cta" :disabled="!ready" @click="setup.step = 2">Review trip</button>
        <button v-else class="cta" :disabled="!ready" @click="commit(true)">Generate suggested plan</button>
      </footer>
      <template #fallback><div class="scroll" /></template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.setup { background:var(--paper); }.setup__body{padding-bottom:28px}.setup__head{padding:18px 20px 0}
.setup__panel{width:min(100%,600px);margin:0 auto;padding:20px;display:flex;flex-direction:column;gap:14px}.setup__panel--wide{width:min(100%,760px)}.setup__panel h1{margin:0;font-size:29px;line-height:1.1}.setup__panel>p{color:var(--text-muted);line-height:1.5}
.route-card{padding:17px;border:1.5px solid var(--warm-border);border-radius:var(--r-card);text-align:left;background:#fff;box-shadow:var(--sh-template)}.route-card strong,.route-card span{display:block}.route-card strong{font:700 17px var(--font-display)}.route-card span{margin-top:4px;color:var(--text-muted);font-size:13px;line-height:1.4}
.route-card--link{color:inherit;text-decoration:none}.route-card--link:hover{border-color:var(--c-navy)}
.chip-row{display:flex;flex-wrap:wrap;gap:7px}.chip-row button{padding:8px 11px;border-radius:var(--r-pill);background:#f1f3f7;color:var(--text-muted);font-size:13px}.chip-row button.on{background:var(--c-navy);color:#fff}.setup__hint{font-size:12px}.brief{padding:12px;border-radius:var(--r-row);background:#edf5ef;font-size:13px}.brief p{margin-top:5px}.brief small{display:block;margin-top:8px;color:var(--text-faint)}fieldset{border:0;padding:0}legend{margin-bottom:8px;font-size:13px;font-weight:700}
.anchors-form{padding:14px;border:1px solid var(--warm-border);border-radius:var(--r-card)}.anchors-form__head{display:flex;justify-content:space-between;gap:12px}.anchors-form__head p{margin-top:3px;color:var(--text-faint);font-size:12px}.anchors-form__head button{margin-left:8px;color:var(--c-navy);font-size:12px;font-weight:700}.anchor-row{display:grid;grid-template-columns:2fr 1.2fr 1fr 1.6fr auto;gap:7px;margin-top:10px}.anchor-row>.place-picker{grid-column:1/-1}.anchor-row>button{display:grid;place-items:center;color:var(--warn-ink);min-width:32px;min-height:32px}.setup-error{padding:10px;border-radius:var(--r-row);background:var(--warn-bg);color:var(--warn-ink)!important;font-size:12px}@media(max-width:650px){.anchor-row{grid-template-columns:1fr 1fr}.anchor-row select{grid-column:1/-1}}
.review{margin:0}.review div{padding:11px 0;border-bottom:1px solid var(--warm-rule)}.review dt{font-size:11px;text-transform:uppercase;color:var(--text-faint);font-weight:700}.review dd{margin:3px 0 0;color:var(--text)}
.setup__foot{flex:none;display:flex;gap:12px;padding:12px 20px max(26px,env(safe-area-inset-bottom));border-top:1px solid var(--warm-rule);background:var(--paper)}.setup__foot .cta{flex:1}.setup__panel :deep(.tdf__required){padding:0}.setup__panel :deep(.tdf__optional){padding-inline:0}
.extra{background:white;border:1px solid var(--warm-border);border-radius:var(--r-row);padding:14px}
.extra summary{cursor:pointer;font-weight:700}
.extra small{display:block;margin:4px 0 0 18px;font-weight:400;color:var(--text-muted)}
.extra .field,.extra .anchors-form__head{margin-top:12px}
.review dd,.setup__panel h1{overflow-wrap:anywhere}
</style>
