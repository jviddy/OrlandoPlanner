// Holiday dates are aligned by distance to Easter or Thanksgiving, otherwise by calendar date.
// Historical season boundaries from park-data/data/parkcrowds/events.csv (markers, never individual parties).
const seasons: Record<string,Record<string,string>> = {
  "usf_rock_universe": {
    "2023-01-27": "2023-01-29",
    "2024-01-26": "2024-01-28",
    "2025-01-24": "2025-01-26"
  },
  "usf_mardi_gras": {
    "2023-02-04": "2023-04-16",
    "2024-02-03": "2024-04-14",
    "2025-02-01": "2025-04-06"
  },
  "usf_hhn": {
    "2023-09-01": "2023-11-04",
    "2024-08-30": "2024-11-03",
    "2025-08-28": "2025-11-02"
  },
  "epcot_arts": {
    "2023-01-13": "2023-02-20",
    "2024-01-12": "2024-02-19",
    "2025-01-17": "2025-02-24"
  },
  "epcot_flower": {
    "2023-03-01": "2023-07-05",
    "2024-02-28": "2024-05-27",
    "2025-03-05": "2025-06-02"
  },
  "epcot_foodwine": {
    "2023-07-27": "2023-11-18",
    "2024-08-29": "2024-11-23",
    "2025-08-28": "2025-11-22"
  },
  "mk_halloween": {
    "2023-08-11": "2023-11-01",
    "2024-08-09": "2024-10-31",
    "2025-08-15": "2025-10-31"
  },
  "mk_christmas": {
    "2023-11-09": "2023-12-22",
    "2024-11-08": "2024-12-22",
    "2025-11-07": "2025-12-21"
  },
  "hw_jollywood": {
    "2023-11-11": "2023-12-16",
    "2024-11-07": "2024-12-18",
    "2025-11-08": "2025-12-22"
  },
  "epcot_holidays": {
    "2023-11-24": "2023-12-30",
    "2024-11-29": "2024-12-30",
    "2025-11-28": "2025-12-30"
  }
}
const series: Record<string,string[]> = {
  ep:['epcot_arts','epcot_flower','epcot_foodwine','epcot_holidays'],
  mk:['mk_halloween','mk_christmas'],hs:['hw_jollywood'],
  usf:['usf_mardi_gras','usf_hhn','usf_rock_universe']
}
const names:Record<string,string> = {
  epcot_arts:'Festival of the Arts',epcot_flower:'Flower & Garden',epcot_foodwine:'Food & Wine',
  epcot_holidays:'Festival of the Holidays',mk_halloween:'Halloween party',mk_christmas:'Christmas party',
  hw_jollywood:'Jollywood Nights',usf_mardi_gras:'Mardi Gras',usf_hhn:'Halloween Horror Nights',usf_rock_universe:'Rock the Universe'
}
export interface ScheduleRow {date?:string;type:string;openingTime?:string;closingTime?:string;description?:string}
const day = 86400000
const iso = (n:number)=>new Date(n).toISOString().slice(0,10)
const clock = (s?:string)=>s?.match(/T(\d\d:\d\d)/)?.[1]
function easter(y:number){
  // Gregorian computus for 1900–2099
  const a=y%19, b=(19*a+24)%30, c=(2*(y%4)+4*(y%7)+6*b+5)%7
  const correction=(b===29&&c===6)||(b===28&&c===6&&a>10)?7:0
  return Date.UTC(y,2,22+b+c-correction)
}
function thanksgiving(y:number){
  const nov=new Date(Date.UTC(y,10,1))
  return +nov+(21+(11-nov.getUTCDay())%7)*day
}
function analogue(date:string,y:number){
  const t=Date.parse(date), year=Number(date.slice(0,4))
  for(const holiday of [easter,thanksgiving]){
    const offset=t-holiday(year)
    if(Math.abs(offset)<=9*day)return holiday(y)+offset
  }
  return Date.UTC(y,+date.slice(5,7)-1,+date.slice(8))
}
export function historyMonths(date:string,today:string){
  const months=new Set<string>()
  for(let y=+today.slice(0,4);y>=+today.slice(0,4)-3;y--){
    const center=analogue(date,y)
    for(const offset of [-14,0,14]){
      const month=iso(center+offset*day).slice(0,7)
      if(month<=today.slice(0,7))months.add(month)
    }
  }
  for(let m=1;m<=Number(today.slice(5,7));m++)months.add(today.slice(0,5)+String(m).padStart(2,'0'))
  for(const n of [0,30,60])months.add(iso(Date.parse(today)-n*day).slice(0,7))
  return [...months]
}
export function forecast(park:string,date:string,today:string,history:ScheduleRow[],published:ScheduleRow[]){
  const closed=published.some(r=>r.type==='CLOSED')
  if(closed || date<today || Date.parse(date)>Date.parse(today)+400*day)return null
  const known=published.some(r=>r.type==='OPERATING')
  const weekday=new Date(date).getUTCDay()
  const nights=new Set(history.filter(r=>r.type==='TICKETED_EVENT' && (clock(r.openingTime)||'')>='17:00' &&
    !/extended|entry|hopping|extra magic/i.test(r.description||'')).map(r=>r.date))
  const samples=new Map<string,{hours:string;weight:number;party:boolean;seasonal:boolean}>()
  for(const row of history){
    const d=row.date, start=clock(row.openingTime),end=clock(row.closingTime)
    if(!d || d>=today || !start || !end || row.type!=='OPERATING' || new Date(d).getUTCDay()!==weekday)continue
    const age=(Date.parse(today)-Date.parse(d))/day
    const gap=Math.abs(Date.parse(d)-analogue(date,+d.slice(0,4)))/day
    if(age>1461 || (gap>14 && age>60 && d.slice(0,4)!==today.slice(0,4)))continue
    const seasonal=gap<=14
    const weight=seasonal ? (15-gap)/(1+age/730) : age<=60 ? 1.5 : 0.2
    const party=nights.has(d)||(park==='usf' && end>='16:00' && end<='18:00')
    samples.set(d,{hours:start+'–'+end,weight,party,seasonal})
  }
  const season=[...samples.values()].filter(s=>s.seasonal)
  const majority=season.length>=4 && season.filter(s=>s.party).length>=season.length*0.55
  const events:string[]=[]
  for(const key of series[park]||[]){
    if(date.startsWith('2027') && ['epcot_arts','epcot_flower','usf_mardi_gras','usf_rock_universe'].includes(key))continue
    const matches=Object.entries(seasons[key]||{}).filter(([a,b])=>a.slice(5)<=date.slice(5)&&date.slice(5)<=b.slice(5)&&b<today)
    if(matches.length<2)continue
    if(/halloween|christmas|jollywood|hhn/.test(key)){
      if(majority&&!known&&!published.some(r=>r.type==='TICKETED_EVENT')) events.push(names[key]+' · possible night')
    }else events.push(names[key]+' · likely season')
  }
  const totals=new Map<string,number>()
  let total=0
  for(const {hours,weight} of samples.values()){
    totals.set(hours,(totals.get(hours)||0)+weight)
    total+=weight
  }
  const best=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]
  const hours=!known && season.length>=3 && best && !(park==='vb'&&date<'2027-04-01') ? best[0] : ''
  if(!hours && !events.length)return null
  return {hours,events,samples:samples.size,confidence:best && season.length>=6 && best[1]/total>=0.7?'higher':'limited',asOf:today}
}
