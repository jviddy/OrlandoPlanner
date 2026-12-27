import { HOTELS, RESTAURANTS, LOCATIONS } from './places'
export type TravelMode = 'Walk' | 'Bus' | 'Monorail' | 'Boat' | 'Skyliner'
export interface TravelLeg { from:string; to:string; mode:TravelMode; min:number; max:number; note?:string }
export interface TravelRoute { legs:TravelLeg[]; min:number; max:number }
export const TRANSPORT_SOURCES = [
  { label:'Disney bus routes and water park transfers', url:'https://disneyworld.disney.go.com/guest-services/bus-transportation/' },
  { label:'Monorail routes', url:'https://disneyworld.disney.go.com/guest-services/monorail-transportation/' },
  { label:'Water transportation', url:'https://disneyworld.disney.go.com/guest-services/water-transportation/' },
  { label:'Disney Skyliner', url:'https://disneyworld.disney.go.com/skyliner/' },
]
const parkIds=['mk','ep','hs','ak','disney-springs','boardwalk','typhoon-lagoon','blizzard-beach']
export const TRANSPORT_NODES:Record<string,string> = {
  ...Object.fromEntries(parkIds.map(id=>[id,LOCATIONS[id]!])),
  ...Object.fromEntries(HOTELS.filter(p=>p.resort==='disney').map(p=>[p.id,p.name])),
  ttc:'Transportation and Ticket Center', 'ep-gateway':'EPCOT International Gateway',
  'skyliner-hub':'Caribbean Beach Skyliner station', 'generation-gap':'Pop Century / Art of Animation Skyliner station',
  'fantasia-gardens':'Fantasia Gardens Miniature Golf', 'winter-summerland':'Winter Summerland Miniature Golf',
}
export const DISNEY_DESTINATIONS = [
  ...parkIds.map(id=>({id,name:TRANSPORT_NODES[id]!,group:'Parks and districts'})),
  ...['ttc','ep-gateway','fantasia-gardens','winter-summerland'].map(id=>({id,name:TRANSPORT_NODES[id]!,group:'Other activities and hubs'})),
  ...HOTELS.filter(p=>p.resort==='disney').map(p=>({id:p.id,name:p.name,group:'Hotels'})),
  ...RESTAURANTS.filter(p=>p.resort==='disney').map(p=>({id:p.id,name:p.name+' · '+p.location,group:'Dining'})),
]
const edges:TravelLeg[]=[]
function add(a:string,b:string,mode:TravelMode,min:number,max:number,note?:string) {
  edges.push({from:a,to:b,mode,min,max,note},{from:b,to:a,mode,min,max,note})
}
function direct(a:string,b:string,mode:TravelMode,min:number,max:number,note?:string) {edges.push({from:a,to:b,mode,min,max,note})}
const hotels=HOTELS.filter(p=>p.resort==='disney' && p.category!=='Partner hotel' && p.category!=='Luxury partner hotel')
const parks=['mk','ep','hs','ak']
const mkg=new Set(['contemporary','bay-lake-tower','grand-floridian','grand-floridian-villas','polynesian','polynesian-villas','wilderness-lodge','boulder-ridge','copper-creek','fort-wilderness-cabins','fort-wilderness-campsites'])
const epg=new Set(['beach-club','beach-club-villas','yacht-club','boardwalk-inn','boardwalk-villas'])
const sky=new Set(['caribbean-beach','riviera','pop-century','art-animation'])
for(const hotel of hotels) {
  for(const park of parks) {
    if(park==='mk'&&mkg.has(hotel.id)) continue
    if((park==='ep'||park==='hs')&&(epg.has(hotel.id)||sky.has(hotel.id)))continue
    const near=hotel.nearbyParkIds.includes(park)
    add(hotel.id,park,'Bus',near?20:30,near?45:60,'Check hotel transport signs; includes a typical wait.')
  }
  direct(hotel.id,'disney-springs','Bus',25,55,'Check operating hours.')
  direct('disney-springs',hotel.id,'Bus',25,55,'Disney Springs to resort may require hotel stay or dining/experience reservation.')
}
// Direct park hopping between the non-Magic Kingdom parks by bus, subject to operating hours.
add('ak','hs','Bus',25,50,'Park-to-park service; check the app on the day.')
add('ak','ep','Bus',25,50,'Park-to-park service; check the app on the day.')
add('mk','ak','Bus',30,60,'Park-to-park service; check the app on the day.')
add('mk','hs','Bus',30,60,'Park-to-park service; check the app on the day.')
// Monorail resort loop is directional; no imaginary direct service to EPCOT.
const loop=['mk','contemporary','ttc','polynesian','grand-floridian']
for(let i=0;i<loop.length;i++) for(let stops=1;stops<loop.length;stops++) direct(loop[i]!,loop[(i+stops)%loop.length]!,'Monorail',6+stops*3,15+stops*4,'Resort monorail; stay aboard through intermediate stops.')
add('mk','ttc','Monorail',10,25,'Express monorail')
add('ttc','ep','Monorail',20,35,'EPCOT line; change at the TTC')
add('mk','ttc','Boat',20,40,'Ferryboat')
add('mk','contemporary','Walk',8,15)
add('mk','grand-floridian','Walk',15,25)
add('grand-floridian','polynesian','Walk',10,20)
add('polynesian','ttc','Walk',8,15)
for(const h of ['grand-floridian','polynesian','wilderness-lodge','fort-wilderness-campsites']) add('mk',h,'Boat',20,45,'Water launch; wait varies with weather and service.')
add('contemporary','wilderness-lodge','Boat',20,45,'Resort water taxi; check operating hours.')
add('wilderness-lodge','fort-wilderness-campsites','Boat',20,45,'Resort water taxi; check operating hours.')
// Shared resort/campus nodes.
for(const [a,b] of [['bay-lake-tower','contemporary'],['grand-floridian-villas','grand-floridian'],['polynesian-villas','polynesian'],['boulder-ridge','wilderness-lodge'],['copper-creek','wilderness-lodge'],['beach-club-villas','beach-club'],['boardwalk-villas','boardwalk-inn'],['jambo-house','animal-kingdom-lodge'],['boardwalk-inn','boardwalk']]) add(a!,b!,'Walk',3,12)
add('fort-wilderness-cabins','fort-wilderness-campsites','Bus',12,35,'Internal Fort Wilderness shuttle; allow time to reach the marina.')
add('kidani-village','animal-kingdom-lodge','Walk',10,20)
for(const hotel of ['boardwalk','beach-club','yacht-club','swan','dolphin','swan-reserve']) {
  add(hotel,'ep-gateway','Walk',8,22)
  add(hotel,'hs','Walk',15,35)
}
for(const hotel of ['boardwalk','beach-club','yacht-club','swan','dolphin']) {
  add(hotel,'ep-gateway','Boat',15,40,'FriendShip boat; wait and stops vary.')
  add(hotel,'hs','Boat',20,45,'FriendShip boat; wait and stops vary.')
}
add('ep-gateway','hs','Walk',20,35)
add('ep-gateway','hs','Boat',25,50,'FriendShip boat')
add('ep','ep-gateway','Walk',20,35,'This crosses EPCOT: valid admission and park opening hours required. Not a free public shortcut.')
// Skyliner branches: change at Caribbean Beach for another branch.
add('caribbean-beach','skyliner-hub','Walk',5,15)
add('riviera','skyliner-hub','Skyliner',8,20,'Change at Caribbean Beach if continuing to Hollywood Studios or Pop Century.')
add('riviera','ep-gateway','Skyliner',12,25)
add('skyliner-hub','hs','Skyliner',10,22)
add('skyliner-hub','generation-gap','Skyliner',8,20)
add('generation-gap','pop-century','Walk',5,12)
add('generation-gap','art-animation','Walk',5,12)
for(const h of ['old-key-west','saratoga-springs','port-orleans-riverside','port-orleans-french-quarter']) add(h,'disney-springs','Boat',25,55,'Sassagoula boat; resort access from Disney Springs may require a reservation.')
add('saratoga-springs','disney-springs','Walk',12,35)
add('port-orleans-riverside','port-orleans-french-quarter','Walk',10,20)
add('disney-springs','typhoon-lagoon','Bus',15,35,'Transfer at Disney Springs; water park must be open.')
add('ak','blizzard-beach','Bus',15,35,'Transfer at Animal Kingdom; water park must be open.')
for(const id of ['coronado-springs','all-star-movies','all-star-sports','all-star-music']) add(id,'blizzard-beach','Bus',15,35,'Direct water park service on open days.')
add('dolphin','fantasia-gardens','Walk',8,18)
add('blizzard-beach','winter-summerland','Walk',3,10,'Check entrance and water park operating hours.')
const restaurantById=new Map(RESTAURANTS.filter(p=>p.resort==='disney').map(p=>[p.id,p]))
export function destinationName(id:string):string {return restaurantById.get(id)?.name ?? TRANSPORT_NODES[id] ?? id}
/** Dijkstra over the conservative maximum time; timed estimates, not schedules.
 * Stop at park gates for transfers. Never use an interior EPCOT crossing to reach an unrelated destination.
 */
export function travelBetween(from:string,to:string):TravelRoute|null {
  const f=restaurantById.get(from), t=restaurantById.get(to)
  const a=f?.locationId ?? from, b=t?.locationId ?? to
  if(!TRANSPORT_NODES[a] || !TRANSPORT_NODES[b])return null
  if(from===to)return {legs:[],min:0,max:0}
  if(a===b) return {legs:[{from,to,mode:'Walk',min:5,max:25,note:'Within the same site; check the exact restaurant or building location.'}],min:5,max:25}
  const distance=new Map<string,number>([[a,0]])
  const previous=new Map<string,TravelLeg>()
  const visited=new Set<string>()
  while(true) {
    const next=[...distance].filter(([k])=>!visited.has(k)).sort((x,y)=>x[1]-y[1])[0]
    if(!next) return null
    const [id,dist]=next
    if(id===b) break
    visited.add(id)
    for(const e of edges) {
      if(e.from!==id || visited.has(e.to))continue
      // The internal EPCOT walk is only permitted for a journey starting or ending at EPCOT.
      if(((e.from==='ep'&&e.to==='ep-gateway')||(e.from==='ep-gateway'&&e.to==='ep')) && a!=='ep' && b!=='ep')continue
      const newDist=dist+e.max
      if(newDist<(distance.get(e.to)??Infinity)){distance.set(e.to,newDist);previous.set(e.to,e)}
    }
  }
  const legs:TravelLeg[]=[]
  let cursor=b
  while(cursor!==a) {const e=previous.get(cursor);if(!e)return null;legs.unshift(e);cursor=e.from}
  if(f)legs.unshift({from, to:a,mode:'Walk',min:5,max:20,note:'Approximate walk from restaurant to transport point.'})
  if(t)legs.push({from:b,to,mode:'Walk',min:5,max:20,note:'Approximate walk to restaurant; admission/security may apply.'})
  return {legs,min:legs.reduce((sum,e)=>sum+e.min,0),max:legs.reduce((sum,e)=>sum+e.max,0)}
}
