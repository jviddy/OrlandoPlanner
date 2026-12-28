export function shortHotel(name:string) {
  return name.replace(/^(?:Disney['’]s|Universal['’]s|Universal Orlando|Loews)\s+/i,'')
    .replace(/\s+(?:Resort|Hotel)(?: at Universal Orlando)?$/i,'') || name
}
export function earlier(time:string, minutes:number) {
  if (!/^\d\d:\d\d$/.test(time)) return ''
  const value = +time.slice(0,2)*60 + +time.slice(3) - minutes
  return value < 0 ? '' : String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0')
}
