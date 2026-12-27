<script setup lang="ts">
import { recommendMeals } from '~/data/mealRecommendations'
import type { MealPeriod, MealStyle, MealBudget } from '~/data/mealRecommendations'
import type { Place } from '~/data/places'

const props = defineProps<{
  initialPeriod: MealPeriod
  parkIds: (string | null | undefined)[]
  stayNames?: string[]
}>()
const emit = defineEmits<{ choose: [place: Place, period: MealPeriod] }>()
const store = useTripStore()
const period = ref<MealPeriod>(props.initialPeriod)
const style = ref<MealStyle>('any')
const budget = ref<MealBudget>('any')
const nearbyOnly = ref(true)
const limit = ref(4)
const suggestions = computed(() => recommendMeals({
  period: period.value, style: style.value, budget: budget.value, nearbyOnly: nearbyOnly.value,
}, props.parkIds, props.stayNames, store.restaurantPreferences ?? [], store.ticketDays))
watch(period, value => { if (value === 'snack' && style.value === 'character') style.value = 'any' })
watch([period, style, budget, nearbyOnly], () => { limit.value = 4 })
</script>

<template>
  <section class="meal-chooser" aria-label="Help me choose a restaurant">
    <div class="meal-chooser__filters">
      <label class="field">
        <span>Meal</span>
        <select v-model="period" class="input input--sm">
          <option value="breakfast">Breakfast</option>
          <option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option>
          <option value="snack">Snack or treat</option>
        </select>
      </label>
      <label class="field">
        <span>Dining style</span>
        <select v-model="style" class="input input--sm">
          <option value="any">Anything</option>
          <option value="quick">Quick service</option>
          <option value="table">Sit-down restaurant</option>
          <option value="character" :disabled="period === 'snack'">Character dining</option>
          <option value="lounge">Lounge / small bites</option>
        </select>
      </label>
      <label class="field">
        <span>Approximate price (USD)</span>
        <select v-model="budget" class="input input--sm">
          <option value="any">Any budget</option>
          <option value="value">Up to $15</option>
          <option value="mid">$15–35</option>
          <option value="special">$35+ / special occasion</option>
        </select>
      </label>
    </div>
    <label class="meal-chooser__nearby">
      <input v-model="nearbyOnly" type="checkbox" />
      Stick to my planned parks, nearby resort areas and hotel
    </label>
    <div v-if="suggestions.length" class="meal-chooser__results">
      <button v-for="result in suggestions.slice(0, limit)" :key="result.place.id"
        type="button" class="meal-chooser__result" @click="emit('choose', result.place, period)">
        <span class="meal-chooser__name">{{ result.place.name }}</span>
        <span>{{ result.place.location }} · {{ result.character ? 'Character dining' : result.place.category }}</span>
        <span>{{ result.place.price }}</span>
        <span class="meal-chooser__reason">{{ result.reason }} <span aria-hidden="true">→</span></span>
      </button>
      <button v-if="limit < suggestions.length" type="button" class="meal-chooser__link" @click="limit += 4">
        More suggestions
      </button>
    </div>
    <div v-else class="meal-chooser__empty">
      No matching restaurants in the catalogue. Try another meal, style or budget.
      <button v-if="nearbyOnly" type="button" class="meal-chooser__link" @click="nearbyOnly = false">
        Search further afield
      </button>
    </div>
    <small>Planning suggestions only. Check the menu, opening hours, park admission and reservations before visiting.</small>
  </section>
</template>

<style scoped>
.meal-chooser { display: grid; gap: 11px; padding: 12px; border: 1px solid var(--warm-border); border-radius: var(--r-row); background: #f8f9fc; }
.meal-chooser__filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 135px), 1fr)); gap: 8px; }
.meal-chooser__filters > * { min-width: 0; }
.meal-chooser__nearby { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: var(--text-muted); }
.meal-chooser__nearby input { accent-color: var(--c-navy); flex: none; margin-top: 2px; }
.meal-chooser__results { display: grid; gap: 7px; }
.meal-chooser__result { display: grid; gap: 3px; padding: 10px; text-align: left; color: var(--text-muted); background: white; border: 1px solid var(--warm-border); border-radius: var(--r-sheet-tile); font-size: 12px; overflow-wrap: anywhere; }
.meal-chooser__result:hover, .meal-chooser__result:focus-visible { border-color: var(--c-navy); }
.meal-chooser__name { font-weight: 700; color: var(--c-navy); font-size: 14px; }
.meal-chooser__reason { color: var(--c-navy); font-weight: 600; display: flex; justify-content: space-between; }
.meal-chooser__link { display: block; text-align: left; color: var(--c-navy); font-weight: 600; font-size: 13px; padding: 4px 0; }
.meal-chooser__empty, small { color: var(--text-muted); font-size: 12px; }
</style>
