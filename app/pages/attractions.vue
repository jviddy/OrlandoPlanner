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
const rides:Record<string,string>={
 mk:"TRON Lightcycle / Run|Seven Dwarfs Mine Train|Space Mountain|Big Thunder Mountain Railroad|Tiana’s Bayou Adventure|Pirates of the Caribbean|Jungle Cruise|Haunted Mansion|Peter Pan’s Flight|It’s a Small World|PeopleMover|Dumbo the Flying Elephant|The Barnstormer|Under the Sea|The Many Adventures of Winnie the Pooh|Mad Tea Party|Happily Ever After",
 ep:"Guardians of the Galaxy: Cosmic Rewind|Remy’s Ratatouille Adventure|Frozen Ever After|Test Track|Soarin’|Living with the Land|Spaceship Earth|Mission: SPACE|The Seas with Nemo & Friends|Journey Into Imagination|Gran Fiesta Tour|Journey of Water|Luminous",
 hs:"Rise of the Resistance|Slinky Dog Dash|Tower of Terror|Mickey & Minnie’s Runaway Railway|Toy Story Mania!|Millennium Falcon: Smugglers Run|Star Tours|Alien Swirling Saucers|Indiana Jones Epic Stunt Spectacular|Beauty and the Beast – Live on Stage|Fantasmic!",
 ak:"Avatar Flight of Passage|Kilimanjaro Safaris|Expedition Everest|Na’vi River Journey|Kali River Rapids|Festival of the Lion King|Gorilla Falls Exploration Trail|Maharajah Jungle Trek|Finding Nemo: The Big Blue… and Beyond!|Zootopia: Better Zoogether!",
 usf:"Revenge of the Mummy|Harry Potter and the Escape from Gringotts|E.T. Adventure|Men in Black Alien Attack|Transformers: The Ride 3D|Despicable Me Minion Mayhem|Villain-Con Minion Blast|The Bourne Stuntacular|Hogwarts Express – King’s Cross|Trolls Trollercoaster",
 ioa:"Hagrid’s Magical Creatures Motorbike Adventure|Jurassic World VelociCoaster|The Incredible Hulk Coaster|Harry Potter and the Forbidden Journey|The Amazing Adventures of Spider-Man|Jurassic Park River Adventure|Skull Island: Reign of Kong|Dudley Do-Right’s Ripsaw Falls|Popeye & Bluto’s Bilge-Rat Barges|Flight of the Hippogriff|The Cat in the Hat|Hogwarts Express – Hogsmeade",
 eu:"Stardust Racers|Mario Kart: Bowser’s Challenge|Mine-Cart Madness|Yoshi’s Adventure|Harry Potter and the Battle at the Ministry|Monsters Unchained|Curse of the Werewolf|Hiccup’s Wing Gliders|Dragon Racer’s Rally|Fyre Drill|Constellation Carousel|The Untrainable Dragon|Le Cirque Arcanus",
 sw:"Mako|Manta|Kraken|Ice Breaker|Pipeline|Penguin Trek|Journey to Atlantis|Infinity Falls|Orca Encounter",
 'busch-gardens-tampa-bay':"Iron Gwazi|Cheetah Hunt|SheiKra|Montu|Kumba|Cobra’s Curse|Tigris|Serengeti Express",
 'legoland-florida':"The Dragon|Coastersaurus|LEGO NINJAGO The Ride|Lost Kingdom Adventure|MINILAND USA"
}
const filterPark=ref('')
onMounted(()=>{
 const id=store.days.find(d=>d.id===route.query.day)?.parkId
 if(id) location.value=filterPark.value=id
})
const list=computed(()=>(store.wishes??[]).filter(w=>!filterPark.value||w.location===filterPark.value))
const options=computed(()=>(rides[filterPark.value]?.split('|')??[]).filter(t=>!list.value.some(w=>w.title.toLowerCase()===t.toLowerCase())))
function add(names:string[]){
 if(locked.value)return
 const current=store.wishes??[]
 store.wishes=[...current,...names.slice(0,500-current.length).map(title=>({title,location:filterPark.value,priority:'want' as const}))]
}
const dragging=ref(-1),over=ref(-1)
function move(from:number,to:number){
 if(locked.value||from===to||!list.value[from]||!list.value[to])return
 const sorted=[...list.value]
 const [w]=sorted.splice(from,1)
 sorted.splice(to,0,w!)
 let index=0
 store.wishes=(store.wishes??[]).map(item=>!filterPark.value||item.location===filterPark.value?sorted[index++]!:item)
}
function drag(e:PointerEvent){
 if(dragging.value<0)return
 const container=(e.currentTarget as HTMLElement).closest('main')!
 const rect=container.getBoundingClientRect()
 if(e.clientY<rect.top+50)container.scrollTop-=12
 if(e.clientY>rect.bottom-60)container.scrollTop+=12
 const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-rank]')
 if(row)over.value=Number(row.getAttribute('data-rank'))
}
function grab(e:PointerEvent,i:number){
 if(locked.value)return
 ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
 dragging.value=over.value=i
}
function drop(){
 move(dragging.value,over.value)
 dragging.value=over.value=-1
}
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
 filterPark.value=location.value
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
<header><h1>Attraction priorities</h1><TripNav active="attractions"/></header>
<main class="scroll">
<label>Park<select class="input" v-model="filterPark" @change="location=filterPark;active=null">
<option value="">All saved attractions</option>
<option v-for="id in Object.keys(rides)" :key="id" :value="id">{{parkName(id)}}</option>
<option v-for="p in locations.filter(p=>!rides[p.id])" :key="p.id" :value="p.id">{{p.name}}</option>
</select></label>
<div v-if="!locked && options.length" class="box">
<div class="row"><strong class="grow">Park highlights</strong><button :disabled="(store.wishes?.length||0)+options.length>500" @click="add(options)">Add all {{options.length}}</button></div>
<div class="suggestions"><button v-for="name in options" :key="name" :disabled="(store.wishes?.length||0)>=500" @click="add([name])">+ {{name}}</button></div>
</div>
<details v-if="!locked"><summary>+ Custom attraction</summary>
<form v-if="!locked" @submit.prevent="save">
<label>Ride, show or experience<input class="input" v-model="title" maxlength="160" required placeholder="e.g. Jungle Cruise or evening fireworks"/></label>
<div class="row">
<label>Location<select class="input" v-model="location"><option value="">Anywhere</option><option v-for="p in locations" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
<label>Priority<select v-model="priority" class="input"><option value="must">Must do</option><option value="want">Would like</option><option value="maybe">Maybe</option></select></label>
<button class="on" :disabled="!title.trim()||(store.wishes?.length||0)>=500">+ Save</button>
</div></form></details>
<h2>{{list.length}} saved · {{list.filter(w=>!matches(w).length).length}} unscheduled</h2>
<p v-if="!locked && list.length">Drag ⠿ to rank · ★ Must do</p>
<article v-for="(w,i) in list" :data-rank="i" :class="{target:over===i,dragged:dragging===i}" :key="JSON.stringify([w.title,w.location])">
<div class="row">
<button v-if="!locked" class="handle" :aria-label="'Drag '+w.title" @pointerdown="grab($event,i)" @pointermove="drag" @pointerup="drop" @pointercancel="dragging=over=-1" @lostpointercapture="dragging=over=-1">⠿</button>
<b>{{i+1}}</b><div class="grow"><strong>{{w.title}}</strong><p>{{w.location?parkName(w.location,store.customActivities):'Anywhere'}}</p></div>
<button class="star" :disabled="locked" :aria-label="'Must do '+w.title" :aria-pressed="w.priority==='must'" @click="w.priority=w.priority==='must'?'want':'must'">{{w.priority==='must'?'★':'☆'}}</button>
<template v-if="!locked"><button :disabled="!i" :aria-label="'Move up '+w.title" @click="move(i,i-1)">↑</button><button :disabled="i===list.length-1" :aria-label="'Move down '+w.title" @click="move(i,i+1)">↓</button></template></div>
<div class="row">
<NuxtLink v-for="d in matches(w)" :key="d.id" :to="{path:'/plan',query:{day:d.id}}">{{dateLabel(d.date)}} →</NuxtLink>
<button v-if="!locked" @click="start(w)">+ Add to day</button><button v-if="!locked" type="button" class="remove-item" :aria-label="'Remove ' + w.title" title="Remove" @click="remove(w)"><AppIcon name="trash" :size="15" /></button>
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
.handle{touch-action:none;cursor:grab;user-select:none;font-size:21px}
.target{outline:2px solid var(--c-navy)}
.dragged{opacity:.6}
.star{font-size:21px}
.star[aria-pressed=true]{color:#975900;background:#fff1c5}
.suggestions{display:flex;flex-wrap:wrap;gap:5px;max-height:155px;overflow:auto}
article{padding:8px;gap:4px}
article .grow{flex:1 1 75px}
article button{padding:7px}
article .row{gap:5px}
summary{padding:10px 0;color:var(--c-navy);font-weight:700;cursor:pointer}
button.remove-item{display:inline-grid;place-items:center;width:32px;min-height:32px;padding:0;color:var(--warn-ink);background:transparent;flex:none}
</style>