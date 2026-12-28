<script setup lang="ts">
import { PARKS, parkName } from '~/data/parks'
import type { AttractionWish } from '~/types/trip'
import { parseISO, useDates } from '~/composables/useDates'
import { useServerTrip } from '~/composables/useServerTrip'
const store=useTripStore()
const {meta,isServerBacked}=useServerTrip()
const locked=computed(()=>isServerBacked(store.tripId)&&!meta.value?.canEdit)
const {dowDayMon,time12}=useDates()
const {dayCell}=useDayCell()
const dateLabel=(date:string)=>dowDayMon(parseISO(date))
onMounted(()=>{if(!store.hasTrip) navigateTo('/new',{replace:true})})

useHead({title:'Attractions · Orlando Planner'})
const route=useRoute()
const title=ref('')
const location=ref('')
const priority=ref<AttractionWish['priority']>('want')
const ranks={must:0,want:1,maybe:2}
const list=computed(()=>[...(store.wishes??[])].sort((a,b)=>ranks[a.priority]-ranks[b.priority]||a.title.localeCompare(b.title)))
const locations=computed(()=>[...PARKS,...store.customActivities])
const active=ref<AttractionWish|null>(null)
const date=ref('')
const time=ref('')
const duration=ref(30)
const matches=(w:AttractionWish)=>store.days.filter(d=>d.items.some(i=>i.title===w.title && (i.parkId||'')===w.location))
const suitable=(id:string,w:AttractionWish)=>store.days.some(d=>d.id===id && !!w.location && [d.parkId,d.secondParkId,d.thirdParkId].includes(w.location))
function save(){
 if(locked.value||!title.value.trim())return
 const wishes=store.wishes??[]
 const name=title.value.trim()
 if(wishes.some(w=>w.title.toLowerCase()===name.toLowerCase() && w.location===location.value)){window.alert('Already saved at this location.');return}
 store.wishes=[...wishes,{title:name,location:location.value,priority:priority.value}]
 title.value=''
}
function start(w:AttractionWish){
 active.value=w
 date.value=store.days.find(d=>d.id===route.query.day)?.id??store.days.find(d=>suitable(d.id,w))?.id??''
 time.value=''
}
function schedule(){
 const w=active.value
 const i=store.dayIndexById(date.value)
 if(!w||locked.value||i<0)return
 store.addItem(i,{kind:'idea',title:w.title,state:'idea',time:time.value,parkId:w.location||null,duration:Number(duration.value)||0})
 active.value=null
}
function remove(w:AttractionWish){
 if(!locked.value)store.wishes=store.wishes?.filter(item=>item!==w)
}
</script>
<template>
<div class="screen hub"><ClientOnly><template v-if="store.hasTrip">
<header><h1>Attraction wishlist</h1><TripNav active="attractions"/></header>
<main class="scroll">
<form v-if="!locked" @submit.prevent="save">
<label>Ride, show or experience<input class="input" v-model="title" maxlength="160" required placeholder="e.g. Jungle Cruise or evening fireworks"/></label>
<div class="row">
<label>Location<select class="input" v-model="location"><option value="">Anywhere</option><option v-for="p in locations" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
<label>Priority<select v-model="priority" class="input"><option value="must">Must do</option><option value="want">Would like</option><option value="maybe">Maybe</option></select></label>
<button class="on" :disabled="!title.trim()||list.length>=500">+ Save</button>
</div></form>
<h2>{{list.length}} saved · {{list.filter(w=>!matches(w).length).length}} unscheduled</h2>
<article v-for="w in list" :key="JSON.stringify([w.title,w.location])">
<div class="row"><div class="grow"><strong>{{w.title}}</strong><p>{{w.location?parkName(w.location,store.customActivities):'Anywhere'}}</p></div>
<select class="input grow" :aria-label="'Priority for '+w.title" :disabled="locked" v-model="w.priority"><option value="must">Must do</option><option value="want">Would like</option><option value="maybe">Maybe</option></select></div>
<div class="row">
<NuxtLink v-for="d in matches(w)" :key="d.id" :to="{path:'/plan',query:{day:d.id}}">{{dateLabel(d.date)}} →</NuxtLink>
<button v-if="!locked" @click="start(w)">+ Add to day</button><button v-if="!locked" @click="remove(w)">Remove from list</button>
</div>
<form v-if="active===w && !locked" @submit.prevent="schedule">
<label>Trip day<select required v-model="date" class="input"><option value="">Select a date</option><option v-for="(d,i) in store.days" :key="d.id" :value="d.id">{{suitable(d.id,w)?'★ ':''}}{{dateLabel(d.date)}} · {{dayCell(i).short||'Unset'}}</option></select></label>
<div class="row"><label>Time (optional)<input type="time" v-model="time" class="input"/></label><label>Minutes<input type="number" min="0" max="1440" v-model.number="duration" class="input"/></label></div>
<div class="row"><button class="on">Add to itinerary</button><button type="button" @click="active=null">Cancel</button></div></form>
</article></main></template></ClientOnly></div>
</template>
<style scoped>
.hub{background:var(--sand);color:var(--text);font-size:13px}
header{padding:14px 16px;background:var(--paper);border-bottom:1px solid var(--warm-border)}
h1{font:700 23px var(--font-display)}h2{font-size:16px;margin:12px 0 2px}
main{padding:14px 14px 80px}
article,form,.box{display:grid;gap:10px;padding:14px;background:white;border:1px solid var(--warm-border);border-radius:14px;margin:8px 0;overflow-wrap:anywhere}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.row>*{min-width:0}
.row label,.grow{flex:1 1 120px}
label{display:grid;gap:4px;font-weight:600;color:var(--text-muted);font-size:12px}
.input{width:100%;min-width:0;font-size:14px}
button,a{color:var(--c-navy);font-weight:700;padding:8px 0}
button{background:#eff4fb;border-radius:9px;padding:10px}
button.on{background:var(--c-navy);color:white}
button:disabled{opacity:.5}
p,small{color:var(--text-muted);line-height:1.45}
.warn{color:var(--warn-ink);font-weight:700}
strong{font-size:15px}
</style>