<script setup lang="ts">
import { timeline } from '~/utils/timeline'
import { findPlace } from '~/data/places'
import { earlier, shortHotel } from '~/utils/dayTiming'
import { destinationName, travelBetween } from '~/data/disneyTransport'
import { parkName, resolvePark } from '~/data/parks'
import { formatRoute } from '~/data/airports'
import { parseISO, useDates } from '~/composables/useDates'
import { useCrowdPredictions } from '~/composables/useCrowdPredictions'

const props = defineProps<{ index: number; selected?: boolean; readOnly?: boolean }>()
const emit = defineEmits<{ select: []; change: []; addMeal: []; addBooking: []; addIdea: []; editDetails: [] }>()
const store = useTripStore()
const { dowShort, dayMon, time12 } = useDates()
const { ensureLoaded: ensureCrowdsLoaded, prediction: crowdPrediction, backgroundStyle: crowdBackgroundStyle } = useCrowdPredictions()

const day = computed(() => store.days[props.index]!)
const activity = computed(() =>
  [day.value.parkId, day.value.secondParkId, day.value.thirdParkId]
    .filter((id): id is string => Boolean(id))
    .map((id) => parkName(id, store.customActivities))
    .join(' + ') || 'Day not set',
)
const hotels = computed(() => store.hotelsForDate(day.value.date))
const flights = computed(() => store.flights.filter((flight) => flight.date === day.value.date))
const parkTimes = computed(()=>[day.value.parkId,day.value.secondParkId,day.value.thirdParkId].filter((id):id is string=>!!id))
function setArrival(id:string,event:Event,leave=false){
  if(props.readOnly)return
  const time=(event.target as HTMLInputElement).value
  const title=(leave?'Leave ':'Arrive at ')+parkName(id,store.customActivities)
  const existing=day.value.items.find(item=>item.kind==='idea'&&item.parkId===id&&item.title===title)
  if(existing){
    if(time)store.updateItem(props.index,existing.id,{time})
    else store.removeItem(props.index,existing.id)
  }else if(time)store.addItem(props.index,{kind:'idea',state:'idea',time,title,parkId:id})
}
function arrival(id:string){
  return day.value.items.find(item=>item.kind==='idea'&&item.parkId===id&&item.title==='Arrive at '+parkName(id,store.customActivities))?.time || ''
}
const stops = computed(()=>timeline([...day.value.items,...flights.value.map(f=>({
  id:f.id, title:formatRoute(f.fromCode,f.toCode)||f.route||'Flight', kind:'fixed' as const, state:'booked' as const, time:f.departTime, anchor:'date' as const
}))], flights.value.length ? '' : findPlace('hotel',hotels.value[0] || '')?.id))
const hours = ref<Record<string,string[]>>({})
const early = ref(false)
const summary = computed(()=>[...new Set([
  ...parkTimes.value.map(id=>parkName(id,store.customActivities)),
  ...day.value.items.filter(i=>i.kind==='dining' && findPlace('restaurant',i.title)?.category==='Table service').map(i=>i.title)
])])
function departure(id:string) {
  return day.value.items.find(i=>i.kind==='idea'&&i.parkId===id&&i.title==='Leave '+parkName(id,store.customActivities))?.time || ''
}
const first = computed(()=>parkTimes.value[0] || '')
const opening = (id:string,pattern:RegExp)=>hours.value[id]?.find(l=>pattern.test(l))?.match(/\d\d:\d\d/)?.[0] || ''
const earlyTime = computed(()=>opening(first.value,/early (theme park )?(entry|admission)/i))
const morning = computed(()=>{
  const id=first.value
  const open=early.value && earlyTime.value || opening(id,/^Park hours/)
  const target=earlier(open,45)
  const hotel=hotels.value.length===1 && !flights.value.length ? hotels.value[0] : ''
  const from=findPlace('hotel',hotel || '')?.id
  const route=from && id ? travelBetween(from,id) : null
  const at=arrival(id)||target
  return {target,route,hotel,leave:route ? earlier(at,route.max) : ''}
})
const rows = computed(()=>{
  const result = stops.value.map(stop=>({...stop,hint:false}))
  function suggest(time:string,title:string) {
    if (!time) return
    const [stop]=timeline([{id:'suggest-'+title,kind:'idea',state:'idea',anchor:'plan',time,title}])
    if(stop)result.push({...stop,hint:true})
  }
  const {target,hotel,leave,route}=morning.value
  if(leave && hotel && route) suggest(leave,'Leave '+shortHotel(hotel)+' · '+route.legs.map(l=>l.mode).join(' + ')+' · up to '+route.max+' min')
  if(target) suggest(target,'At gates for rope drop')
  for(const id of parkTimes.value){
    const name=parkName(id,store.customActivities)
    const start=opening(id,/^Park hours/)
    const prefix=hours.value[id]?.some(l=>l.endsWith(' · estimated'))?'Est. ':''
    if(start) suggest(start,prefix+name+' opens')
    const end=hours.value[id]?.find(l=>l.startsWith('Park hours'))?.split('–')[1]?.slice(0,5)
    if(end) suggest(end,prefix+name+' closes')
  }
  function order(row:typeof result[number]){
    if(!row.item.time)return '99'
    return row.hint && row.item.title.endsWith(' closes') && row.item.time<'05:00'?'25'+row.item.time:row.item.time
  }
  return result.sort((a,b)=>order(a).localeCompare(order(b)))
})
const locationWarnings = computed(() => day.value.items.filter(
  (item) => item.parkId && ![day.value.parkId, day.value.secondParkId, day.value.thirdParkId].includes(item.parkId),
))
const crowd = computed(() => crowdPrediction(day.value.date, day.value.parkId))
const crowdScope = computed(() => crowd.value?.source === 'activity'
  ? resolvePark(day.value.parkId, store.customActivities)?.short ?? 'Activity'
  : 'Orlando')

function removeMeal(itemId: string) {
  if (props.readOnly) return
  const item = day.value.items.find(item => item.id === itemId && item.kind === 'dining')
  if (!item) return
  if (window.confirm(`Remove ${item.title} from this day? This only removes it from your planner; it does not cancel a reservation.`)) {
    store.removeItem(props.index, itemId)
  }
}

onMounted(() => void ensureCrowdsLoaded())
</script>

<template>
  <article class="plan-card" :class="{ 'plan-card--selected': selected }" tabindex="0" :aria-current="selected ? 'true' : undefined" :aria-label="`Day ${index + 1}: ${activity}`" @click="emit('select')" @keydown.enter.self="emit('select')" @keydown.space.prevent.self="emit('select')">
    <header class="plan-card__head">
      <div><p>Day {{ index + 1 }}</p><h2>{{ dowShort(parseISO(day.date)) }} {{ dayMon(parseISO(day.date)) }}</h2></div>
      <button
        type="button"
        class="plan-card__day-picker"
        :aria-label="`Choose headline activities for day ${index + 1}`"
        title="Choose headline activities"
        :disabled="readOnly"
        @click.stop="emit('change')"
      >
        <DayCircle :park-id="day.parkId" :second-park-id="day.secondParkId" :third-park-id="day.thirdParkId" :size="36" />
      </button>
    </header>

    <section class="plan-card__activity">
      <ul><li v-for="point in summary" :key="point">{{ point }}</li><li v-if="!summary.length">Day not set</li></ul>
      <button v-if="!readOnly" type="button" @click.stop="emit('change')">Edit activities</button>
      <span
        v-if="crowd"
        class="plan-card__crowd"
        :style="crowdBackgroundStyle(day.date, day.parkId)"
        :title="crowd.source === 'activity' ? 'Activity-specific prediction' : 'Orlando prediction; no activity-specific prediction is available'"
      >Crowd · {{ crowdScope }} · {{ crowd.label }} · {{ crowd.score }}/{{ crowd.max }}</span>
    </section>

    <ParkSchedule v-for="park in parkTimes" :key="park + day.date" :park="park" :date="day.date" @hours="hours[park]=$event" />

    <div v-if="hotels.length" class="plan-card__anchors">
      <div v-for="hotel in hotels" :key="hotel" class="plan-card__hotel"><AppIcon name="bed" :size="14" /><SavedPlace :name="hotel" kind="hotel" /></div>

    </div>

    <div v-if="locationWarnings.length" class="plan-card__warning" role="status">
      <AppIcon name="warn" :size="15" />
      <div>
        <strong>{{ locationWarnings.length === 1 && locationWarnings[0]?.kind === 'dining' ? 'Meal location to check' : 'Locations to check' }}</strong>
        <p v-for="item in locationWarnings" :key="item.id">{{ item.title }} is at {{ parkName(item.parkId, store.customActivities) }}, but the day's plan is {{ activity }}.</p>
        <button v-if="!readOnly" type="button" @click.stop="emit('editDetails')">Review details →</button>
      </div>
    </div>

    <section class="plan-card__details">
      <div class="timeline-head"><span class="group-label">Daily timeline</span><NuxtLink to="/transport">Disney transport ↗</NuxtLink></div>
      <details v-if="parkTimes.length && !readOnly" class="arrivals">
        <summary>Set arrival &amp; departure</summary>
        <div v-for="id in parkTimes" :key="id">
          <strong>{{parkName(id,store.customActivities)}}</strong>
          <label>Arrive<input type="time" :value="arrival(id)" @change="setArrival(id,$event)" /></label>
          <label>Leave<input type="time" :value="departure(id)" @change="setArrival(id,$event,true)" /></label>
        </div>
      </details>
      <label v-if="earlyTime" class="guide"><input v-model="early" type="checkbox" /> Plan for early entry at {{time12(earlyTime)}} if eligible</label>
      <p v-if="morning.target" class="guide">Rope drop · 45 min before {{early && earlyTime ? 'early entry' : 'opening'}}. {{ morning.route ? 'Hotel estimate uses your arrival time or rope drop. Check first transport.' : 'No hotel transfer estimate.' }}</p>
      <p v-if="!rows.length" class="plan-card__empty">Add a meal, booking or idea to start your timeline.</p>
      <template v-for="{item,route,origin,to,tight,hint} in rows" :key="item.id">
        <NuxtLink v-if="route && !(morning.leave && item.parkId===first && item.title.startsWith('Arrive at '))" class="journey" :to="{path:'/transport', query:{from:origin,to}}">
          {{ shortHotel(destinationName(origin)) }} → {{ destinationName(to) }} · {{ route.legs.map(l=>l.mode).join(' + ') }} · est. {{ route.min }}–{{ route.max }} min
        </NuxtLink>
        <p v-if="tight" class="tight">Check timing. The previous activity or transfer may overlap.</p>
        <div class="plan-card__item" :class="{hint}">
        <time>{{ item.time ? time12(item.time) : 'Flexible' }}<small v-if="item.duration">{{ item.duration }} min</small></time><SavedPlace v-if="item.kind === 'dining'" :name="item.title" kind="restaurant" /><span v-else>{{ item.title }}<em v-if="hint && !item.title.match(/ (opens|closes)$/)"> · suggested</em></span><div class="plan-card__item-actions">
          <small v-if="item.anchor === 'date'">Fixed</small>
          <button v-if="item.kind === 'dining' && !readOnly" type="button" :aria-label="'Remove '+item.title+' from plan'" title="Remove from plan" @click.stop="removeMeal(item.id)"><AppIcon name="trash" :size="15" /></button>
        </div>
      </div>
      </template>
      <NuxtLink v-if="!readOnly" :to="{path:'/attractions',query:{day:day.id}}">+ Schedule an attraction</NuxtLink>
    </section>

    <SwapDays v-if="!readOnly && store.days.length>1" :index="index" />
    <section v-if="day.note.trim() || !readOnly" class="plan-card__notes">
      <div class="plan-card__notes-head"><span class="group-label">Day notes</span><DayNotes :day-id="day.id" :read-only="readOnly" /></div>
      <p v-if="day.note.trim()" class="plan-card__note">{{ day.note }}</p>
    </section>
    <div v-if="!readOnly" class="plan-card__actions">
      <button type="button" @click.stop="emit('addMeal')">+ Meal</button>
      <button type="button" @click.stop="emit('addBooking')">+ Booking</button>
      <button type="button" @click.stop="emit('addIdea')">+ Idea</button>
      <button type="button" class="plan-card__open" @click.stop="emit('editDetails')">Edit details <span aria-hidden="true">→</span></button>
    </div>
  </article>
</template>

<style scoped>
.plan-card { width:min(100%, 420px); min-height:430px; display:flex; flex-direction:column; gap:15px; padding:18px; border:1.5px solid var(--warm-border); border-radius:20px; background:#fff; box-shadow:var(--sh-week); text-align:left; }
.plan-card--selected { border-color:var(--c-navy); box-shadow:0 0 0 2px rgb(19 39 74 / 12%), var(--sh-week); }
.plan-card__head { display:flex; align-items:center; justify-content:space-between; gap:14px; }
.plan-card__head p { color:var(--text-faint); font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }
.plan-card__head h2 { margin-top:3px; font:700 22px/1.1 var(--font-display); color:var(--text); }
.plan-card__day-picker { flex:none; width:44px; height:44px; display:grid; place-items:center; border-radius:50%; }
.plan-card__day-picker:focus-visible { outline:3px solid var(--c-navy); outline-offset:3px; }
.plan-card__activity { display:grid; grid-template-columns:1fr auto; gap:5px 10px; padding:14px; border-radius:var(--r-card); background:var(--sand); }
.plan-card__activity .group-label { grid-column:1 / -1; }
.plan-card__activity strong { min-width:0; font-size:15px; color:var(--text); }
.plan-card__activity button { color:var(--c-navy); font-size:12px; font-weight:700; }
.plan-card__crowd { grid-column:1 / -1; justify-self:start; margin-top:4px; padding:5px 8px; border-radius:8px; background:var(--crowd-bg, #f5f4ef); color:var(--text-muted); font-size:10.5px; font-weight:700; }
.plan-card__anchors { display:flex; flex-direction:column; gap:7px; padding-bottom:13px; border-bottom:1px solid var(--warm-rule); }
.plan-card__hotel { display:flex; align-items:flex-start; gap:7px; color:var(--text-muted); font-size:12px; }
.plan-card__hotel > svg { flex:none; margin-top:2px; }
.plan-card__anchors p { display:flex; align-items:center; gap:7px; color:var(--text-muted); font-size:12px; }
.plan-card__warning { display:flex; align-items:flex-start; gap:7px; padding:9px 10px; border-radius:var(--r-alert); background:var(--warn-bg); color:var(--warn-ink); font-size:12px; font-weight:700; }
.plan-card__warning > svg { flex:none; margin-top:2px; }
.plan-card__warning > div { min-width:0; display:grid; gap:5px; }
.plan-card__warning p { font-weight:500; line-height:1.4; overflow-wrap:anywhere; }
.plan-card__warning button { text-align:left; font-weight:700; color:var(--warn-ink); text-decoration:underline; }
.plan-card__details { display:flex; flex-direction:column; gap:7px; }
.plan-card__empty { color:var(--text-faint); font-size:12px; }
.plan-card__item { display:grid; grid-template-columns:64px minmax(0, 1fr) auto; gap:7px; align-items:baseline; font-size:12px; }
.plan-card__item-actions { display:flex; flex-direction:column; align-items:flex-end; gap:3px; }
.plan-card__item-actions button { color:var(--warn-ink); font-size:11px; font-weight:700; padding:6px 2px; text-decoration:underline; }
.plan-card__item time { color:var(--text-faint); font-size:11px; }
.plan-card__item span { color:var(--text); font-weight:600; }
.plan-card__item small { padding:3px 6px; border-radius:var(--r-pill); background:#eef0f3; color:var(--text-faint); font-size:9px; font-weight:700; text-transform:uppercase; }
.plan-card__notes-head { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.arrivals{font-size:12px;color:var(--c-navy);font-weight:700}
.arrivals summary{cursor:pointer;padding:6px 0}
.arrivals label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0}
.arrivals input{border:1px solid var(--warm-border);border-radius:8px;padding:7px}
.timeline-head { display:flex;align-items:center;justify-content:space-between }
.plan-card__details a {color:var(--c-navy);font-size:12px;font-weight:700}
.plan-card__details .journey {background:#eef5fb;padding:8px 10px;border-radius:8px;line-height:1.5}
.tight {font-size:12px;color:var(--warn-ink)}
.plan-card__item {border-left:2px solid #ccddef;padding:8px 0 8px 10px}
.plan-card__item time small {display:block;margin-top:4px}
.plan-card__note { display:block; padding:10px 12px; border-left:3px solid var(--warm-border); color:var(--text-muted); font-size:12px; line-height:1.45; white-space:pre-wrap; overflow-wrap:anywhere; }
@media (min-width:760px) { .plan-card__note { display:block; } }
.plan-card__actions { display:grid; grid-template-columns:auto auto auto minmax(0, 1fr); gap:6px; margin-top:auto; padding-top:13px; border-top:1px solid var(--warm-rule); }
.plan-card__actions button { padding:8px; border-radius:9px; background:#f2f4f9; color:var(--c-navy); font-size:11px; font-weight:800; }
.plan-card__actions .plan-card__open { display:flex; align-items:center; justify-content:space-between; background:var(--c-navy); color:#fff; }
@media (min-width:760px) { .plan-card { width:340px; min-width:340px; } }
.plan-card__activity ul{padding-left:16px;font-size:13px;font-weight:650;line-height:1.4;list-style:disc}
.guide,.plan-card__item em{font-size:11px;color:var(--text-muted);line-height:1.35}
.plan-card__item.hint span{color:#446384;font-weight:500}
@media(max-width:759px){
.plan-card{padding:12px;gap:7px;border:0;box-shadow:none;border-radius:14px}
.plan-card__head>div{display:flex;align-items:baseline;gap:9px}
.plan-card__head h2{font-size:17px;margin:0}
.plan-card__activity{padding:0;background:none;align-items:start;gap:3px}
.plan-card__crowd{margin:0;padding:2px 5px}
.plan-card__anchors{padding-bottom:5px}
.plan-card__details{gap:2px}
.plan-card__item{position:relative;grid-template-columns:56px minmax(0,1fr) auto;padding:4px 0 4px 9px;gap:4px;line-height:1.3}
.plan-card__item::before{content:'';position:absolute;left:-4px;top:9px;width:6px;height:6px;border-radius:50%;background:#7299c3}
.plan-card__item time{font-variant-numeric:tabular-nums;color:var(--text-muted)}
.plan-card__item small{padding:0;background:none}
.plan-card__item time small{margin-top:0}
.plan-card__item-actions button{display:grid;place-items:center;width:28px;height:28px;padding:0}
.plan-card__details .journey{padding:3px 8px;font-size:11px}
.plan-card__actions{padding-top:6px;grid-template-columns:repeat(4,1fr);gap:3px}
.plan-card__actions button{padding:7px 3px}
}
</style>
