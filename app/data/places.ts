/** Static planning catalogue. Prices are US dollars, not live quotes.
 * Source directories: https://disneyworld.disney.go.com/resorts/ and /dining/
 * https://www.universalorlando.com/web/en/us/places-to-stay/hotels/at-a-glance/hotels-overview
 * https://www.universalorlando.com/web/en/us/theme-parks/epic-universe/dining
 * Catalogue is intentionally extensible; see docs/place-catalogue.md.
 */
import { resolvePark } from './parks'
import type { TicketDays } from '../types/trip'

export type PlaceKind = 'hotel' | 'restaurant'
export type PlaceResort = 'disney' | 'universal'
export interface Place {
  id: string
  name: string
  kind: PlaceKind
  resort: PlaceResort
  /** Stable park or hotel node, never a display label. */
  locationId: string
  location: string
  nearbyParkIds: string[]
  category: string
  price: string
  /** Approximate catalogue price tier (1–4); not a live quote. */
  priceBand?: number
  url: string
  linkLabel: string
  aliases?: string[]
}
export const LOCATIONS: Record<string, string> = {
  mk: 'Magic Kingdom', ep: 'EPCOT', hs: 'Hollywood Studios', ak: 'Animal Kingdom',
  'disney-springs': 'Disney Springs', boardwalk: 'Disney’s BoardWalk',
  'typhoon-lagoon': 'Typhoon Lagoon', 'blizzard-beach': 'Blizzard Beach',
  usf: 'Universal Studios Florida', ioa: 'Islands of Adventure', eu: 'Epic Universe',
  vb: 'Volcano Bay', citywalk: 'CityWalk',
}
const disney = 'https://disneyworld.disney.go.com'
const universal = 'https://www.universalorlando.com/web/en/us'
const hotelDirectory = universal + '/places-to-stay/hotels/at-a-glance/hotels-overview'
const diningDirectory = disney + '/dining/'
const universalDining = universal + '/things-to-do/dining'
const disneyAreas: Record<string, string> = { mk:'Magic Kingdom resort area', ep:'EPCOT resort area', hs:'Wide World of Sports resort area', ak:'Animal Kingdom resort area', 'disney-springs':'Disney Springs resort area', boardwalk:'EPCOT resort area' }
const hotelAreas: Record<string, string[]> = { mk:['mk'], ep:['ep','hs','boardwalk'], hs:['hs','ep'], ak:['ak'], 'disney-springs':['disney-springs'], boardwalk:['boardwalk','ep','hs'], eu:['eu'], vb:['vb','ioa','usf','citywalk'], usf:['usf','ioa','citywalk'], ioa:['ioa','usf','citywalk'] }
const disneyHotelRows: Array<[string,string,string,string,string|null]> = [
  [
    "all-star-movies",
    "Disney's All-Star Movies Resort",
    "ak",
    "Value",
    "all-star-movies-resort"
  ],
  [
    "all-star-music",
    "Disney's All-Star Music Resort",
    "ak",
    "Value",
    "all-star-music-resort"
  ],
  [
    "all-star-sports",
    "Disney's All-Star Sports Resort",
    "ak",
    "Value",
    "all-star-sports-resort"
  ],
  [
    "pop-century",
    "Disney's Pop Century Resort",
    "hs",
    "Value",
    "pop-century-resort"
  ],
  [
    "art-animation",
    "Disney's Art of Animation Resort",
    "hs",
    "Value",
    "art-of-animation-resort"
  ],
  [
    "caribbean-beach",
    "Disney's Caribbean Beach Resort",
    "ep",
    "Moderate",
    "caribbean-beach-resort"
  ],
  [
    "coronado-springs",
    "Disney's Coronado Springs Resort",
    "ak",
    "Moderate",
    "coronado-springs-resort"
  ],
  [
    "port-orleans-french-quarter",
    "Disney's Port Orleans Resort - French Quarter",
    "disney-springs",
    "Moderate",
    "port-orleans-resort-french-quarter"
  ],
  [
    "port-orleans-riverside",
    "Disney's Port Orleans Resort - Riverside",
    "disney-springs",
    "Moderate",
    "port-orleans-resort-riverside"
  ],
  [
    "contemporary",
    "Disney's Contemporary Resort",
    "mk",
    "Deluxe",
    "contemporary-resort"
  ],
  [
    "grand-floridian",
    "Disney's Grand Floridian Resort & Spa",
    "mk",
    "Deluxe",
    "grand-floridian-resort-and-spa"
  ],
  [
    "polynesian",
    "Disney's Polynesian Village Resort",
    "mk",
    "Deluxe",
    "polynesian-resort"
  ],
  [
    "wilderness-lodge",
    "Disney's Wilderness Lodge",
    "mk",
    "Deluxe",
    "wilderness-lodge-resort"
  ],
  [
    "animal-kingdom-lodge",
    "Disney's Animal Kingdom Lodge",
    "ak",
    "Deluxe",
    "animal-kingdom-lodge"
  ],
  [
    "beach-club",
    "Disney's Beach Club Resort",
    "ep",
    "Deluxe",
    "beach-club-resort"
  ],
  [
    "yacht-club",
    "Disney's Yacht Club Resort",
    "ep",
    "Deluxe",
    "yacht-club-resort"
  ],
  [
    "boardwalk-inn",
    "Disney's BoardWalk Inn",
    "boardwalk",
    "Deluxe",
    "boardwalk-inn"
  ],
  [
    "riviera",
    "Disney's Riviera Resort",
    "ep",
    "Deluxe Villas",
    "riviera-resort"
  ],
  [
    "old-key-west",
    "Disney's Old Key West Resort",
    "disney-springs",
    "Deluxe Villas",
    "old-key-west-resort"
  ],
  [
    "saratoga-springs",
    "Disney's Saratoga Springs Resort & Spa",
    "disney-springs",
    "Deluxe Villas",
    "saratoga-springs-resort-and-spa"
  ],
  [
    "bay-lake-tower",
    "Bay Lake Tower at Disney's Contemporary Resort",
    "mk",
    "Deluxe Villas",
    "bay-lake-tower-at-contemporary"
  ],
  [
    "boulder-ridge",
    "Boulder Ridge Villas at Disney's Wilderness Lodge",
    "mk",
    "Deluxe Villas",
    "boulder-ridge-villas-at-wilderness-lodge"
  ],
  [
    "copper-creek",
    "Copper Creek Villas & Cabins at Disney's Wilderness Lodge",
    "mk",
    "Deluxe Villas",
    "copper-creek-villas-and-cabins"
  ],
  [
    "jambo-house",
    "Disney's Animal Kingdom Villas - Jambo House",
    "ak",
    "Deluxe Villas",
    "animal-kingdom-villas-jambo-house"
  ],
  [
    "kidani-village",
    "Disney's Animal Kingdom Villas - Kidani Village",
    "ak",
    "Deluxe Villas",
    "animal-kingdom-villas-kidani"
  ],
  [
    "beach-club-villas",
    "Disney's Beach Club Villas",
    "ep",
    "Deluxe Villas",
    "beach-club-villas"
  ],
  [
    "boardwalk-villas",
    "Disney's BoardWalk Villas",
    "boardwalk",
    "Deluxe Villas",
    "boardwalk-villas"
  ],
  [
    "polynesian-villas",
    "Disney's Polynesian Villas & Bungalows",
    "mk",
    "Deluxe Villas",
    "polynesian-villas-bungalows"
  ],
  [
    "grand-floridian-villas",
    "The Villas at Disney's Grand Floridian Resort & Spa",
    "mk",
    "Deluxe Villas",
    "villas-at-grand-floridian-resort-and-spa"
  ],
  [
    "fort-wilderness-cabins",
    "The Cabins at Disney's Fort Wilderness Resort",
    "mk",
    "Deluxe Villas",
    "cabins-at-fort-wilderness-resort"
  ],
  [
    "fort-wilderness-campsites",
    "The Campsites at Disney's Fort Wilderness Resort",
    "mk",
    "Campground",
    "campsites-at-fort-wilderness-resort"
  ],
  [
    "swan",
    "Walt Disney World Swan Hotel",
    "ep",
    "Partner hotel",
    "swan-hotel"
  ],
  [
    "dolphin",
    "Walt Disney World Dolphin Hotel",
    "ep",
    "Partner hotel",
    "dolphin-hotel"
  ],
  [
    "swan-reserve",
    "Walt Disney World Swan Reserve",
    "ep",
    "Partner hotel",
    "swan-reserve"
  ],
  [
    "four-seasons",
    "Four Seasons Resort Orlando at Walt Disney World Resort",
    "mk",
    "Luxury partner hotel",
    null
  ]
]
const universalHotelRows: Array<[string,string,string,string,string]> = [
  [
    "portofino-bay",
    "Loews Portofino Bay Hotel",
    "usf",
    "Signature Collection",
    "loews-portofino-bay-hotel"
  ],
  [
    "hard-rock",
    "Hard Rock Hotel",
    "usf",
    "Signature Collection",
    "hard-rock-hotel"
  ],
  [
    "royal-pacific",
    "Loews Royal Pacific Resort",
    "ioa",
    "Signature Collection",
    "loews-royal-pacific-resort"
  ],
  [
    "sapphire-falls",
    "Loews Sapphire Falls Resort",
    "ioa",
    "Signature Collection",
    "loews-sapphire-falls-resort"
  ],
  [
    "helios-grand",
    "Universal Helios Grand Hotel",
    "eu",
    "Signature Collection",
    "universal-helios-grand-hotel"
  ],
  [
    "aventura",
    "Universal Aventura Hotel",
    "vb",
    "Prime Value",
    "universals-aventura-hotel"
  ],
  [
    "stella-nova",
    "Universal Stella Nova Resort",
    "eu",
    "Prime Value",
    "universal-stella-nova-resort"
  ],
  [
    "terra-luna",
    "Universal Terra Luna Resort",
    "eu",
    "Prime Value",
    "universal-terra-luna-resort"
  ],
  [
    "cabana-bay",
    "Universal Cabana Bay Beach Resort",
    "vb",
    "Value",
    "universals-cabana-bay-beach-resort"
  ],
  [
    "surfside",
    "Universal Endless Summer Resort - Surfside Inn and Suites",
    "usf",
    "Value",
    "universals-endless-summer-resort-surfside-inn-and-suites"
  ],
  [
    "dockside",
    "Universal Endless Summer Resort - Dockside Inn and Suites",
    "usf",
    "Value",
    "universals-endless-summer-resort-dockside-inn-and-suites"
  ]
]
const hotelBands: Record<string,string> = {Value:'$ · value; nightly rates vary', Moderate:'$$ · moderate; nightly rates vary', Deluxe:'$$$ · deluxe; nightly rates vary', 'Deluxe Villas':'$$$ · deluxe villas; nightly rates vary', 'Signature Collection':'$$$ · signature; nightly rates vary', 'Prime Value':'$$ · prime value; nightly rates vary', Campground:'Campground; nightly rates vary', 'Partner hotel':'Rates vary by date', 'Luxury partner hotel':'Luxury; nightly rates vary'}
export const HOTELS: Place[] = [...disneyHotelRows.map(([id,name,area,category,slug]): Place => ({
  id, name, kind:'hotel', resort:'disney', locationId:id, location:disneyAreas[area] ?? LOCATIONS[area] ?? area, nearbyParkIds:hotelAreas[area] ?? [area], category, price:hotelBands[category] ?? 'Rates vary', url:slug ? disney+'/resorts/'+slug+'/' : disney+'/resorts/', linkLabel:slug ? 'Hotel website' : 'Official hotel directory'
})), ...universalHotelRows.map(([id,name,area,category,slug]): Place => ({
  id, name, kind:'hotel', resort:'universal', locationId:id, location:area==='eu' ? 'Epic Universe area' : 'Universal Orlando resort area', nearbyParkIds:hotelAreas[area] ?? [area], category, price:hotelBands[category] ?? 'Rates vary', url:universal+'/places-to-stay/'+slug, linkLabel:'Hotel website'
}))]
const hotelById = new Map(HOTELS.map(h=>[h.id,h]))
const disneyDiningRows: Record<string,string[]> = {
  "mk": [
    "Aloha Isle|q|1|aloha-isle",
    "Casey's Corner|q|1|caseys-corner",
    "Cosmic Ray's Starlight Café|q|1|cosmic-ray-starlight-cafe",
    "Pecos Bill Tall Tale Inn and Cafe|q|1|pecos-bill-tall-tale-inn-and-cafe",
    "Sleepy Hollow|q|1|sleepy-hollow",
    "Columbia Harbour House|q|1|columbia-harbour-house",
    "Pinocchio Village Haus|q|1|pinocchio-village-haus",
    "The Lunching Pad|q|1|lunching-pad",
    "Gaston’s Tavern|q|1|gastons-tavern",
    "Be Our Guest Restaurant|t|4|be-our-guest-restaurant|Dinner: $72 adult / $43 child (3–9) + tax and gratuity",
    "Cinderella's Royal Table|t|4|cinderella-royal-table",
    "The Crystal Palace|t|4|crystal-palace|Breakfast: $57 adult / $37 child; lunch: $64 adult / $46 child (3–9) + tax and gratuity",
    "Jungle Navigation Co. LTD Skipper Canteen|t|2|jungle-navigation-skipper-canteen",
    "Liberty Tree Tavern|t|3|liberty-tree-tavern",
    "The Plaza Restaurant|t|2|plaza-restaurant",
    "Tony's Town Square Restaurant|t|2|tonys-town-square-restaurant"
  ],
  "ep": [
    "Regal Eagle Smokehouse|q|1|regal-eagle-smokehouse",
    "Connections Eatery|q|1|connections-eatery",
    "Sunshine Seasons|q|1|sunshine-seasons",
    "La Cantina de San Angel|q|1|la-cantina-de-san-angel",
    "Yorkshire County Fish Shop|q|1|yorkshire-county-fish-shop",
    "Les Halles Boulangerie-Patisserie|q|1|les-halles-boulangerie-patisserie",
    "Katsura Grill|q|1|katsura-grill",
    "Pizza al Taglio|q|1|",
    "Garden Grill Restaurant|t|4|garden-grill-restaurant|Breakfast: $49 adult / $34 child; dinner: $62 adult / $43 child (3–9) + tax and gratuity",
    "Akershus Royal Banquet Hall|t|4|akershus-royal-banquet-hall",
    "Biergarten Restaurant|t|3|biergarten-restaurant",
    "Chefs de France|t|2|chefs-de-france",
    "Le Cellier Steakhouse|t|3|le-cellier-steakhouse",
    "Via Napoli Ristorante e Pizzeria|t|2|via-napoli",
    "San Angel Inn Restaurante|t|2|san-angel-inn-restaurante",
    "La Hacienda de San Angel|t|2|la-hacienda-de-san-angel",
    "Space 220 Restaurant|t|4|space-220",
    "Rose & Crown Dining Room|t|2|rose-and-crown-dining-room",
    "Coral Reef Restaurant|t|2|coral-reef-restaurant",
    "Teppan Edo|t|2|teppan-edo",
    "Takumi-Tei|t|4|takumi-tei",
    "Spice Road Table|t|2|spice-road-table"
  ],
  "hs": [
    "BaseLine Tap House|l|1|baseline-tap-house",
    "Ronto Roasters|q|1|ronto-roasters",
    "Woody's Lunch Box|q|1|woodys-lunch-box",
    "Docking Bay 7 Food and Cargo|q|1|docking-bay-7-food-and-cargo",
    "Backlot Express|q|1|backlot-express",
    "ABC Commissary|q|1|abc-commissary",
    "Hollywood & Vine|t|4|hollywood-and-vine",
    "50's Prime Time Café|t|2|50s-prime-time-cafe",
    "Sci-Fi Dine-In Theater Restaurant|t|2|sci-fi-dine-in-theater",
    "The Hollywood Brown Derby|t|3|hollywood-brown-derby",
    "Roundup Rodeo BBQ|t|3|roundup-rodeo-bbq|Lunch/dinner: $52 adult / $32 child (3–9) + tax and gratuity",
    "Oga's Cantina|l|2|ogas-cantina"
  ],
  "ak": [
    "Satu'li Canteen|q|1|satuli-canteen",
    "Flame Tree Barbecue|q|1|flame-tree-barbecue",
    "Harambe Market|q|1|harambe-market",
    "Mr. Kamal's|q|1|mr-kamals",
    "Pongu Pongu|q|1|pongu-pongu",
    "Yak & Yeti Restaurant|t|2|yak-and-yeti-restaurant",
    "Yak & Yeti Local Food Cafes|q|1|yak-and-yeti-local-food-cafes",
    "Tusker House Restaurant|t|4|tusker-house-restaurant|Breakfast: $52 adult / $35 child; lunch: $64 adult / $43 child + tax and gratuity",
    "Tiffins Restaurant|t|3|tiffins",
    "Nomad Lounge|l|2|nomad-lounge"
  ],
  "disney-springs": [
    "Blaze Fast-Fire'd Pizza|q|1|blaze-fast-fired-pizza",
    "The Polite Pig|q|2|polite-pig",
    "Salt & Straw|q|1|salt-and-straw",
    "Gideon's Bakehouse|q|1|gideons-bakehouse",
    "Chef Art Smith's Homecomin'|t|2|chef-art-smiths-homecomin",
    "Summer House on the Lake|t|2|summer-house-on-the-lake",
    "The BOATHOUSE|t|3|boathouse",
    "D-Luxe Burger|q|1|d-luxe-burger",
    "Chicken Guy!|q|1|chicken-guy",
    "Earl of Sandwich|q|1|earl-of-sandwich",
    "Morimoto Asia|t|3|morimoto-asia",
    "Raglan Road Irish Pub and Restaurant|t|2|raglan-road-irish-pub-and-restaurant",
    "Wine Bar George|t|2|wine-bar-george",
    "Jaleo by José Andrés|t|3|jaleo",
    "Frontera Cocina|t|2|frontera-cocina",
    "T-Rex|t|2|t-rex",
    "Rainforest Cafe at Disney Springs|t|2|rainforest-cafe-disney-springs"
  ],
  "boardwalk": [
    "The Cake Bake Shop Restaurant|t|3|",
    "BoardWalk Ice Cream|q|1|",
    "Flying Fish|t|3|flying-fish",
    "Trattoria al Forno|t|2|trattoria-al-forno"
  ],
  "typhoon-lagoon": [
    "Typhoon Tilly's|q|1|typhoon-tillys"
  ],
  "blizzard-beach": [
    "Lottawatta Lodge|q|1|lottawatta-lodge"
  ],
  "contemporary": [
    "Steakhouse 71|t|2|steakhouse-71",
    "Chef Mickey's|t|4|chef-mickeys|Breakfast: $62 adult / $41 child (3–9) + tax and gratuity",
    "California Grill|t|4|california-grill",
    "Contempo Café|q|1|contempo-cafe"
  ],
  "polynesian": [
    "'Ohana|t|4|ohana|Breakfast: $58 adult / $36 child (3–9); dinner: $69 adult / $46 child (3–9) + tax and gratuity",
    "Kona Cafe|t|2|kona-cafe",
    "Capt. Cook's|q|1|capt-cooks",
    "Trader Sam's Grog Grotto|l|2|trader-sams-grog-grotto"
  ],
  "grand-floridian": [
    "Grand Floridian Cafe|t|2|grand-floridian-cafe",
    "1900 Park Fare|t|4|1900-park-fare",
    "Narcoossee's|t|3|narcoossees",
    "Cítricos|t|3|citricos",
    "Victoria & Albert's|t|4|victoria-and-alberts",
    "Gasparilla Island Grill|q|1|gasparilla-island-grill"
  ],
  "riviera": [
    "Topolino's Terrace - Flavors of the Riviera|t|3|topolinos-terrace",
    "Primo Piatto|q|1|primo-piatto",
    "Bar Riva|l|2|bar-riva"
  ],
  "animal-kingdom-lodge": [
    "Boma - Flavors of Africa|t|3|boma-flavors-of-africa|Dinner: $58 adult / $34 child + tax and gratuity",
    "Jiko - The Cooking Place|t|3|jiko-the-cooking-place",
    "The Mara|q|1|the-mara"
  ],
  "kidani-village": [
    "Sanaa|t|2|sanaa"
  ],
  "beach-club": [
    "Beaches & Cream Soda Shop|t|2|beaches-and-cream-soda-shop",
    "Cape May Cafe|t|3|cape-may-cafe",
    "Beach Club Marketplace|q|1|beach-club-marketplace"
  ],
  "yacht-club": [
    "Ale & Compass Restaurant|t|2|ale-and-compass-restaurant",
    "Yachtsman Steakhouse|t|3|yachtsman-steakhouse"
  ],
  "wilderness-lodge": [
    "Whispering Canyon Cafe|t|2|whispering-canyon-cafe",
    "Story Book Dining at Artist Point|t|4|artist-point",
    "Geyser Point Bar & Grill|l|2|geyser-point-bar-and-grill",
    "Roaring Fork|q|1|roaring-fork"
  ],
  "fort-wilderness-campsites": [
    "Hoop-Dee-Doo Musical Revue|t|4|hoop-dee-doo-musical-revue"
  ],
  "caribbean-beach": [
    "Sebastian's Bistro|t|3|sebastians-bistro",
    "Centertown Market|q|1|centertown-market"
  ],
  "coronado-springs": [
    "Toledo - Tapas, Steak & Seafood|t|3|toledo",
    "Three Bridges Bar & Grill|t|2|three-bridges-bar-and-grill"
  ],
  "port-orleans-riverside": [
    "Boatwright's Dining Hall|t|2|boatwrights-dining-hall",
    "Riverside Mill Food Court|q|1|riverside-mill-food-court"
  ],
  "port-orleans-french-quarter": [
    "Sassagoula Floatworks and Food Factory|q|1|sassagoula-floatworks-and-food-factory"
  ],
  "pop-century": [
    "Everything POP Shopping & Dining|q|1|everything-pop-shopping-and-dining"
  ],
  "art-animation": [
    "Landscape of Flavors|q|1|landscape-of-flavors"
  ],
  "all-star-movies": [
    "World Premiere Food Court|q|1|world-premiere-food-court"
  ],
  "all-star-music": [
    "Intermission Food Court|q|1|intermission-food-court"
  ],
  "all-star-sports": [
    "End Zone Food Court|q|1|end-zone-food-court"
  ],
  "old-key-west": [
    "Olivia's Cafe|t|2|olivias-cafe"
  ],
  "saratoga-springs": [
    "The Artist's Palette|q|1|artists-palette",
    "The Turf Club Bar and Grill|t|2|turf-club-bar-and-grill"
  ]
}
const universalDiningRows: Record<string,string[]> = {
  "usf": [
    "Leaky Cauldron|q|2|leaky-cauldron",
    "Krusty Burger|q|2|krusty-burger",
    "Mel's Drive-In|q|2|mels-drive-in",
    "Louie's Italian Restaurant|q|2|louies-italian-restaurant",
    "Finnegan's Bar & Grill|t|2|finnegans-bar-and-grill",
    "Lombard's Seafood Grille|t|3|lombards-seafood-grille",
    "Today Cafe|q|2|today-cafe",
    "Minion Cafe|q|2|minion-cafe",
    "Fast Food Boulevard|q|2|fast-food-boulevard",
    "The Fountain of Fair Fortune|l|1|fountain-of-fair-fortune"
  ],
  "ioa": [
    "Three Broomsticks|q|2|three-broomsticks",
    "Mythos Restaurant|t|2|mythos-restaurant",
    "Confisco Grille|t|2|confisco-grille",
    "Thunder Falls Terrace|q|2|thunder-falls-terrace",
    "The Burger Digs|q|2|burger-digs",
    "Cafe 4|q|2|cafe-4",
    "Circus McGurkus Cafe Stoo-pendous|q|2|circus-mcgurkus-cafe-stoo-pendous",
    "Green Eggs and Ham Cafe|q|1|green-eggs-and-ham-cafe",
    "Comic Strip Cafe|q|2|comic-strip-cafe",
    "Hog's Head|l|1|hogs-head"
  ],
  "eu": [
    "Café L’air De La Sirène|q|2|cafe-lair-de-la-sirene",
    "Le Gobelet Noir|q|2|le-gobelet-noir",
    "Toadstool Cafe|q|2|toadstool-cafe",
    "Mead Hall|q|2|mead-hall",
    "Das Stakehaus|q|2|das-stakehaus",
    "The Burning Blade Tavern|l|2|the-burning-blade-tavern",
    "De Lacey's Cottage|q|1|de-laceys",
    "Atlantic|t|3|atlantic",
    "The Blue Dragon Pan-Asian Restaurant|t|3|the-blue-dragon-pan-asian-restaurant",
    "The Oak & Star Tavern|q|2|the-oak-and-star-tavern",
    "Pizza Moon|q|2|pizza-moon"
  ],
  "vb": [
    "Kohola Reef Restaurant & Social Club|q|2|kohola-reef-restaurant-and-social-club",
    "Bambu|q|2|bambu",
    "Whakawaiwai Eats|q|2|whakawaiwai-eats",
    "The Feasting Frog|q|2|the-feasting-frog"
  ],
  "citywalk": [
    "The Toothsome Chocolate Emporium & Savory Feast Kitchen|t|2|the-toothsome-chocolate-emporium-and-savory-feast-kitchen",
    "The Cowfish Sushi Burger Bar|t|2|the-cowfish",
    "Antojitos Authentic Mexican Food|t|2|antojitos-authentic-mexican-food",
    "Hard Rock Cafe Orlando|t|2|hard-rock-cafe-orlando",
    "Bigfire|t|3|bigfire",
    "Vivo Italian Kitchen|t|2|vivo-italian-kitchen",
    "NBC Sports Grill & Brew|t|2|nbc-sports-grill-and-brew",
    "Red Oven Pizza Bakery|q|2|red-oven-pizza-bakery",
    "Voodoo Doughnut|q|1|voodoo-doughnut",
    "Bread Box Handcrafted Sandwiches|q|1|bread-box-handcrafted-sandwiches",
    "Bubba Gump Shrimp Co.|t|2|bubba-gump-shrimp-co",
    "Jimmy Buffett's Margaritaville|t|2|jimmy-buffetts-margaritaville"
  ],
  "helios-grand": [
    "Flora Taverna|t|3|",
    "Bar Helios|l|3|"
  ],
  "sapphire-falls": [
    "Amatista Cookhouse|t|2|",
    "Strong Water Tavern|l|2|"
  ],
  "royal-pacific": [
    "Islands Dining Room|t|2|",
    "Jake's American Bar|l|2|"
  ],
  "portofino-bay": [
    "Mama Della's Ristorante|t|3|",
    "Bice Ristorante|t|3|",
    "Trattoria del Porto|t|2|"
  ],
  "hard-rock": [
    "The Kitchen|t|2|",
    "The Palm|t|3|"
  ],
  "cabana-bay": [
    "Bayliner Diner|q|2|"
  ],
  "aventura": [
    "Urban Pantry|q|2|"
  ],
  "stella-nova": [
    "Cosmos Cafe and Market|q|2|"
  ],
  "terra-luna": [
    "Omega Cafe and Market|q|2|"
  ],
  "surfside": [
    "Beach Break Cafe|q|2|"
  ],
  "dockside": [
    "Pier 8 Market|q|2|"
  ]
}
const disneyDiningPaths: Record<string,string> = { mk:'magic-kingdom-park', ep:'epcot', hs:'hollywood-studios', ak:'animal-kingdom', boardwalk:'boardwalk', contemporary:'contemporary-resort', polynesian:'polynesian-resort', 'grand-floridian':'grand-floridian-resort-and-spa', riviera:'riviera-resort', 'animal-kingdom-lodge':'animal-kingdom-lodge', 'kidani-village':'animal-kingdom-villas-kidani', 'beach-club':'beach-club-resort', 'yacht-club':'yacht-club-resort', 'wilderness-lodge':'wilderness-lodge-resort', 'fort-wilderness-campsites':'fort-wilderness-resort', 'caribbean-beach':'caribbean-beach-resort', 'coronado-springs':'coronado-springs-resort', 'port-orleans-riverside':'port-orleans-resort-riverside', 'port-orleans-french-quarter':'port-orleans-resort-french-quarter', 'pop-century':'pop-century-resort', 'art-animation':'art-of-animation-resort', 'all-star-movies':'all-star-movies-resort', 'all-star-music':'all-star-music-resort', 'all-star-sports':'all-star-sports-resort', 'old-key-west':'old-key-west-resort', 'saratoga-springs':'saratoga-springs-resort-and-spa' }
const bands: Record<string,string> = {'1':'$ · up to $14.99', '2':'$$ · $15–34.99', '3':'$$$ · $35–59.99', '4':'$$$$ · $60+'}
export function normalisePlaceName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()
}
function makeRestaurants(rows:Record<string,string[]>, resort:PlaceResort):Place[] {
  return Object.entries(rows).flatMap(([locationId, entries])=>entries.map(row=>{
    const [name='',service='',band='',slug='',fixed=''] = row.split('|')
    const hotel = hotelById.get(locationId)
    const category = service==='q'?'Quick service':service==='l'?'Lounge / snacks':'Table service'
    const price = fixed || (resort==='disney' ? (bands[band] ?? 'See menu')+' per adult · planning band' : (bands[band] ?? 'See menu')+' per adult · rough estimate')
    const path = disneyDiningPaths[locationId] ?? locationId
    const direct = Boolean(slug)
    const url = direct ? (resort==='disney' ? disney+'/dining/'+path+'/'+slug+'/menus/' : universal+'/things-to-do/dining/'+slug) : resort==='disney' ? diningDirectory : locationId==='eu' || locationId==='helios-grand' ? universal+'/theme-parks/epic-universe/dining' : locationId==='citywalk' ? universal+'/theme-parks/citywalk' : hotel ? hotel.url : universalDining
    return { id:'dining-'+locationId+'-'+normalisePlaceName(name).replace(/ /g,'-'), name, kind:'restaurant' as const, resort, locationId, location:hotel?.name ?? LOCATIONS[locationId] ?? locationId, nearbyParkIds:hotel?.nearbyParkIds ?? (locationId==='boardwalk'?['boardwalk','ep','hs']:locationId==='citywalk'?['citywalk','usf','ioa']:[locationId]), category, price, priceBand: Number(band) || undefined, url, linkLabel:direct?(resort==='disney'?'Menu':'Restaurant website'):'Official dining directory' }
  }))
}
export const RESTAURANTS = [...makeRestaurants(disneyDiningRows,'disney'),...makeRestaurants(universalDiningRows,'universal')]
export const PLACES = [...HOTELS,...RESTAURANTS]
const aliases: Record<string,string[]> = { 'caribbean-beach':['Caribbean Beach Resort','Carribean Beach resort','Carribean Beach'],  'dining-mk-cosmic-rays-starlight-cafe':['Cosmic Rays'], 'dining-ep-regal-eagle-smokehouse':['Regal Eagle'], 'dining-ak-satuli-canteen':['Satuli Canteen'], 'dining-eu-toadstool-cafe':['Toadstool Café'], 'dining-riviera-topolinos-terrace-flavors-of-the-riviera':['Topolinos','Topolino’s Terrace'], 'dining-citywalk-the-toothsome-chocolate-emporium-and-savory-feast-kitchen':['Toothsome'], 'dining-disney-springs-chef-art-smiths-homecomin':['Homecomin'], 'dining-polynesian-ohana':['Ohana'], 'dining-hs-baseline-tap-house':['Baseline Taphouse'], 'dining-ep-garden-grill-restaurant':['Garden Grill'], 'dining-ak-yak-and-yeti-restaurant':['Yak and Yeti'] }
for(const p of PLACES) if(aliases[p.id]) p.aliases=aliases[p.id]
export function findPlace(kind: PlaceKind, value: string): Place | undefined {
  const key = normalisePlaceName(value)
  if(!key) return undefined
  const matches = PLACES.filter(p=>p.kind===kind && [p.name,...(p.aliases??[]), ...(kind==='hotel'?[p.name.replace(/^Disney's |^Universal(?:'s)? |^Loews /i,'').replace(/ Resort(?: Hotel)?$/i,'')]:[])].some(x=>normalisePlaceName(x)===key))
  return matches.length===1 ? matches[0] : undefined
}
/** A day in a resort takes priority over an overnight stay elsewhere. For travel/rest days, use the hotel, then a single-resort ticket. */
export function preferredDiningResorts(
  parkIds: readonly (string | null | undefined)[] = [],
  stayNames: readonly string[] = [],
  ticketDays?: TicketDays,
): Set<PlaceResort> {
  const result = new Set<PlaceResort>()
  for (const id of parkIds) {
    const resort = resolvePark(id)?.resort
    if (resort === 'disney' || resort === 'universal') result.add(resort)
  }
  if (result.size) return result
  for (const name of stayNames) {
    const hotel = findPlace('hotel', name)
    if (hotel) result.add(hotel.resort)
  }
  if (result.size) return result
  if (ticketDays?.disney && !ticketDays.universal) result.add('disney')
  if (ticketDays?.universal && !ticketDays.disney) result.add('universal')
  return result
}

/** Search all places, ranking the planned resort before other resorts. */
export function suggestPlaces(kind:PlaceKind, query:string, parkIds:readonly (string|null|undefined)[]=[], stayNames:readonly string[]=[], limit=12, ticketDays?:TicketDays):Place[] {
  const terms=normalisePlaceName(query).split(' ').filter(Boolean)
  const parks=parkIds.filter((id):id is string=>Boolean(id))
  const stays=stayNames.map(n=>findPlace('hotel',n)?.id).filter(Boolean)
  const preferred = kind === 'restaurant' ? preferredDiningResorts(parkIds, stayNames, ticketDays) : new Set<PlaceResort>()
  const rank=(p:Place)=> {
    const exact=parks.indexOf(p.locationId)
    const nearby=p.nearbyParkIds.some(id=>parks.includes(id))
    const atStay=stays.includes(p.locationId)
    const distanceRank = exact>=0 ? exact : atStay ? 4 : nearby ? 5 : 8
    return distanceRank + (preferred.size && !preferred.has(p.resort) ? 100 : 0)
  }
  return PLACES.filter(p=>p.kind===kind && terms.every(term=>normalisePlaceName([p.name,p.location,p.resort,...(p.aliases??[])].join(' ')).includes(term)))
    .sort((a,b)=>rank(a)-rank(b) || Number(!normalisePlaceName(a.name).startsWith(terms.join(' ')))-Number(!normalisePlaceName(b.name).startsWith(terms.join(' '))) || a.name.localeCompare(b.name))
    .slice(0,limit)
}
/** Only use actual planner park IDs, never assign a restaurant in a hotel to a park. */
export function restaurantParkId(place:Place):string|null {
  return place.kind==='restaurant' && Object.hasOwn(LOCATIONS,place.locationId) ? place.locationId : null
}
