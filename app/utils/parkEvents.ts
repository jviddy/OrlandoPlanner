const nights: Record<string, string[]> = {
  "mk": [
    "2027-01-11",
    "2027-01-18",
    "2027-02-01",
    "2027-02-08",
    "2027-02-15",
    "2027-02-22",
    "2027-03-04",
    "2027-03-08",
    "2027-03-15",
    "2027-04-05",
    "2027-04-12",
    "2027-04-26",
    "2027-05-17",
    "2027-05-24",
    "2027-06-14",
    "2027-06-21",
    "2027-06-28",
    "2027-07-15",
    "2027-07-19"
  ],
  "hs": [
    "2027-01-16",
    "2027-01-27",
    "2027-02-13",
    "2027-02-24",
    "2027-03-13",
    "2027-03-17",
    "2027-03-24",
    "2027-04-07",
    "2027-04-24",
    "2027-04-28",
    "2027-05-19",
    "2027-05-26",
    "2027-06-02",
    "2027-06-09",
    "2027-06-16",
    "2027-06-23",
    "2027-06-30",
    "2027-07-05",
    "2027-07-12",
    "2027-07-26",
    "2027-08-04",
    "2027-08-25"
  ],
  "ep": [
    "2027-01-21",
    "2027-02-18",
    "2027-04-01",
    "2027-04-15",
    "2027-04-22",
    "2027-05-06",
    "2027-05-13",
    "2027-06-03",
    "2027-06-12",
    "2027-07-08",
    "2027-07-22",
    "2027-07-29",
    "2027-08-07",
    "2027-08-12",
    "2027-08-19"
  ]
}

export function parkEvents(park: string, date: string) {
  const events: { title: string; url: string }[] = []
  function range(start: string, end: string, title: string, url: string) {
    if (date >= start && date <= end) events.push({ title, url })
  }
  const epcot = 'https://disneyworld.disney.go.com/events-tours/epcot/'
  const universal = 'https://www.universalorlando.com/web/en/us/things-to-do/events/'
  if (park === 'ep') {
    range('2027-01-15','2027-03-01','Festival of the Arts', epcot+'epcot-international-festival-of-the-arts/')
    range('2027-03-10','2027-05-31','Flower & Garden Festival', epcot+'epcot-international-flower-and-garden-festival/')
  }
  if (park === 'usf') {
    range('2027-01-22','2027-01-23','Rock the Universe · separate ticket', universal+'rock-the-universe')
    range('2027-02-06','2027-03-27','Universal Mardi Gras', universal+'mardi-gras')
  }
  if (park === 'sw') {
    range('2027-01-29','2027-05-16','Seven Seas Food Festival · select dates, check schedule','https://seaworld.com/orlando/events/')
  }
  if (nights[park]?.includes(date)) events.push({
    title: 'Disney After Hours · separate ticket',
    url: 'https://disneyparksblog.com/wdw/disney-after-hours-dates-tickets-tips/'
  })
  return events
}
