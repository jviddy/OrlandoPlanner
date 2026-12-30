<script setup lang="ts">
import { toISO,todayUTC,diffDays } from '~/composables/useDates'
import { bookingOpening, diningOpeningInstant } from '~/utils/bookingWindows'
import { mealBookingStatus } from '~/data/diningPlanner'
import { formatRoute } from '~/data/airports'
import type { DayItem } from '~/types/trip'
import { parseISO, useDates } from '~/composables/useDates'
import { useServerTrip } from '~/composables/useServerTrip'
const store=useTripStore()
const {meta,isServerBacked}=useServerTrip()
const locked=computed(()=>isServerBacked(store.tripId)&&!meta.value?.canEdit)
const {dowDayMon,time12}=useDates()
const {dayCell}=useDayCell()
const dateLabel=(date:string)=>dowDayMon(parseISO(date))
onMounted(()=>{if(!store.hasTrip) navigateTo('/new',{replace:true})})

useHead({title:'Holiday checklist · Orlando Planner'})
const show=ref(false)
const title=ref('')
const date=ref('')
const time=ref('')
const deadline=ref('')
const reference=ref('')
const booked=ref(false)
const filter=ref('all')
const editing=ref('')
const today=toISO(todayUTC())
const entries=computed(()=>store.days.flatMap((day,i)=>day.items.filter(item=>item.kind!=='idea'||item.state==='booked').map(item=>{
 const confirmed=item.state==='booked'
 const status=item.kind==='dining'?mealBookingStatus(item):'book'
 const needs=!confirmed&&(status!=='walk-in'||!!item.deadline)
 const due=item.deadline||''
 const opening=bookingOpening(item,day.date,store.hotels,store.startDate,store.endDate)
 return {day,i,item,confirmed,needs,due,status,opening,actionDate:[due,opening?.date].filter(Boolean).sort()[0]||'9999'}
})).sort((a,b)=>Number(b.needs)-Number(a.needs)||a.actionDate.localeCompare(b.actionDate)||a.day.date.localeCompare(b.day.date)||a.item.time.localeCompare(b.item.time)))
const visible=computed(()=>entries.value.filter(e=>filter.value==='all'||(filter.value==='todo'?e.needs:e.confirmed)))
function openingText(d:string){
 const days=diffDays(parseISO(d),parseISO(today))
 return days<0?'Booking window open':days===0?'Opens today':'Opens in '+days+' days'
}
function localTime(d:string){
 return new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(diningOpeningInstant(d))
}
function dueText(d:string){
 const days=diffDays(parseISO(d),parseISO(today))
 return days<0?'Overdue by '+(-days)+' days':days===0?'Due today':'Due in '+days+' days'
}
function add(){
 const i=store.dayIndexById(date.value)
 if(locked.value||i<0||!title.value.trim())return
 store.addItem(i,{title:title.value.trim(),kind:'fixed',state:booked.value?'booked':'idea',time:time.value,deadline:deadline.value,reference:reference.value.trim(),anchor:'date'})
 title.value='';time.value='';deadline.value='';reference.value='';booked.value=false;show.value=false
}
function toggle(i:number,item:DayItem){
 if(locked.value)return
 const confirmed=item.state!=='booked'
 store.updateItem(i,item.id,{state:confirmed?'booked':'idea',anchor:confirmed||item.kind==='fixed'||item.diningCredits?.redeemed?'date':'plan'})
}
const dueEdit=ref('')
const refEdit=ref('')
function edit(item:DayItem){
 editing.value=item.id;dueEdit.value=item.deadline||'';refEdit.value=item.reference||''
}
function save(i:number,item:DayItem){
 if(locked.value)return
 store.updateItem(i,item.id,{deadline:dueEdit.value,reference:refEdit.value.trim()})
 editing.value=''
}
function remove(i:number,item:DayItem){
 if(!locked.value&&window.confirm('Remove '+item.title+' from your itinerary? This will not cancel a reservation.'))store.removeItem(i,item.id)
}
</script>
<template>
<div class="screen hub"><ClientOnly><template v-if="store.hasTrip">
<header><h1>Holiday checklist</h1><TripNav active="bookings"/></header>
<main class="scroll">
<div class="row"><strong class="grow">{{entries.filter(e=>e.needs).length}} to book or check</strong><button v-if="!locked" class="on" @click="show=!show">{{show?'Close':'+ Booking or reminder'}}</button></div>
<form v-if="show && !locked" @submit.prevent="add">
<label>Booking or task<input v-model="title" maxlength="300" required class="input" placeholder="e.g. Airport transfer, park tickets, hotel check-in"/></label>
<div class="row"><label>Visit date<select required class="input" v-model="date"><option value="">Choose a date</option><option v-for="(d,i) in store.days" :key="d.id" :value="d.id">{{dateLabel(d.date)}} · {{dayCell(i).short}}</option></select></label>
<label>Time<input v-model="time" type="time" class="input"/></label></div>
<div class="row"><label>Book by<input v-model="deadline" type="date" class="input"/></label><label>Confirmation reference<input v-model="reference" maxlength="120" class="input"/></label></div>
<div class="row"><label><span><input v-model="booked" type="checkbox"/> Already booked</span></label><button class="on">Save booking</button></div>
</form>
<details v-if="store.hotels.length||store.flights.length||store.carHire" class="box" open>
<summary>Accommodation &amp; travel</summary>
<p v-for="h in store.hotels" :key="h.id">{{h.name}} · {{dateLabel(h.startDate||store.startDate)}} – {{dateLabel(h.endDate||store.endDate)}}</p>
<p v-for="f in store.flights" :key="f.id">{{f.date?dateLabel(f.date):'Date pending'}} {{time12(f.departTime)}} · {{formatRoute(f.fromCode,f.toCode)||f.route||'Flight'}}</p>
<p v-if="store.carHire">Car hire · {{store.carHire}}</p>
<NuxtLink v-if="!isServerBacked(store.tripId)||meta?.role==='owner'||meta?.role==='agent'" to="/edit">Edit trip details →</NuxtLink>
</details>
<div class="row"><button v-for="opt in [{id:'all',label:'All'},{id:'todo',label:'To do'},{id:'booked',label:'Booked'}]" :key="opt.id" :class="{on:filter===opt.id}" @click="filter=opt.id">{{opt.label}}</button><NuxtLink to="/meals">Dining details →</NuxtLink></div>
<p v-if="!visible.length" class="box">No matching bookings.</p>
<article v-for="{day,i,item,confirmed,needs,due,status,opening} in visible" :key="item.id">
<div class="row"><strong class="grow">{{item.title}}</strong><span :class="{warn:needs}">{{confirmed?'Booked':status==='check'?'Check policy':needs?'To book':'Walk-in'}}</span></div>
<div class="row"><NuxtLink :to="{path:'/plan',query:{day:day.id}}">{{dateLabel(day.date)}} {{time12(item.time)}} →</NuxtLink><span v-if="due&&!confirmed" :class="{warn:due<=today}">{{dueText(due)}} · {{dateLabel(due)}}</span></div>
<div v-if="opening && !confirmed" class="booking-opening">
<strong>{{openingText(opening.date)}} · {{dateLabel(opening.date)}}</strong>
<small>{{opening.reason}} · around {{localTime(opening.date)}} (your time). Subject to availability.</small>
<a :href="opening.url" target="_blank" rel="noopener noreferrer">Restaurant &amp; reservations ↗</a>
</div>
<p v-if="item.reference">Reference · {{item.reference}}</p>
<div v-if="!locked" class="row"><button @click="toggle(i,item)">{{confirmed?'Mark unbooked':'Mark booked'}}</button><button @click="edit(item)">Deadline &amp; reference</button><button type="button" class="remove-item" :aria-label="'Remove ' + item.title" title="Remove" @click="remove(i,item)"><AppIcon name="trash" :size="15" /></button></div>
<form v-if="!locked&&editing===item.id" @submit.prevent="save(i,item)">
<div class="row"><label>Book by<input type="date" v-model="dueEdit" class="input"/></label><label>Reference<input class="input" maxlength="120" v-model="refEdit"/></label></div>
<div class="row"><button class="on">Save</button><button type="button" @click="editing=''">Cancel</button></div>
</form></article>
</main></template></ClientOnly></div>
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
.booking-opening{display:grid;gap:4px;background:#f2f6fc;padding:10px;border-radius:10px}
button.remove-item{display:inline-grid;place-items:center;width:32px;min-height:32px;padding:0;color:var(--warn-ink);background:transparent;flex:none}
</style>
