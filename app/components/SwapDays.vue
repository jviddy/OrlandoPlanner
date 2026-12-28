<script setup lang="ts">
const props=defineProps<{index:number}>()
const store=useTripStore()
const {dayCell}=useDayCell()
const {dowDayMon,parseISO}=useDates()
const target=ref('')
const indexB=computed(()=>store.dayIndexById(target.value))
const fixed=computed(()=>[props.index,indexB.value].flatMap(i=>{
  const day=store.days[i]
  return day ? day.items.filter(it=>it.anchor==='date'||it.state==='booked'||it.diningCredits?.redeemed).map(it=>dowDayMon(parseISO(day.date))+' · '+it.title) : []
}))
function swap(){
  if(indexB.value<0 || props.index===indexB.value)return
  store.swapDays(props.index,indexB.value)
  target.value=''
}
</script>
<template>
  <details @click.stop>
    <summary>Swap day plans</summary>
    <select v-model="target" class="input" aria-label="Day to swap with">
      <option value="">Choose another day</option>
      <option v-for="(day,i) in store.days" :key="day.id" :disabled="i===index" :value="day.id">{{ dowDayMon(parseISO(day.date)) }} · {{ dayCell(i).short || 'Unset' }}</option>
    </select>
    <template v-if="indexB>=0">
      <p>Activities, notes and flexible ideas move. Flights, hotels and fixed bookings stay on their dates.</p>
      <p v-for="(entry,i) in fixed" :key="i">Stays on {{ entry }}</p>
      <button type="button" @click="swap">Confirm swap</button>
    </template>
  </details>
</template>
<style scoped>
details{font-size:13px;color:var(--text-muted);line-height:1.5}summary,button{cursor:pointer;color:var(--c-navy);font-weight:700}select,p,button{margin-top:8px}select{width:100%;min-width:0}button{padding:10px 14px;border-radius:10px;background:var(--c-navy);color:white}
</style>