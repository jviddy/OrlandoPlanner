# Resort place catalogue and travel matrix

## First release (December 2026)

The typed catalogue is in `app/data/places.ts`. It seeds 46 hotel entries (including DVC villas/campgrounds and selected Disney partner hotels) and 193 dining entries, including the four Disney and four Universal parks, entertainment districts and selected resort restaurants. It is a curated starting catalogue, not a complete inventory of kiosk, seasonal and hotel dining. The earlier Library Disney dining scraper contains extraction code but no exported CSV/JSON, so it was not run or shipped. Expand the dataset with verified exports as they become available.

- Stable catalogue IDs and location nodes are used internally. Existing trip data stores canonical venue names; exact normalized name matching (and selected aliases) resolves details on read without a storage/schema migration. Free-text entries still work. Future rename migrations should preserve aliases. There is no online reservation or price lookup.
- Disney price bands use the published adult price-band scale (typically entrée price, not a meal total); individually selected bands are indicative unless checked against the official directory. Universal bands are rough planning estimates, not official price classifications. Hotel tiers are relative cost categories, not nightly quotes.
- Selected fixed-menu adult and child prices were taken from Disney's official menu pages in December 2026; only the meal periods listed were checked. Tax/gratuity may be extra; prices change. Hotel costs depend on dates/room type. Some venue links use the official location/slug pattern; links not individually verified should be checked before expanding the catalogue, and the official directories remain the fallback.
- Suggestions rank the day's main/secondary/third actual park, then the guest's current hotel, then nearby areas. Selecting park dining stores its actual park ID; hotel dining is not incorrectly assigned to the nearest park. This preserves existing conflict warnings.
- The independent transport page (`/transport`) calculates a matrix on demand with graph edges in `app/data/disneyTransport.ts`. Restaurants inherit the physical park/district/hotel node with estimated walking/access time. It returns a conservative route by minimising the sum of upper estimates. Times include indicative waits, not live arrival or routing times. Adjacent campuses, transit interchanges and direction of the resort monorail are represented explicitly. EPCOT interior access is never treated as an unrestricted shortcut. Partner hotel/other destinations without confirmed connections show no known complimentary route; no invented direct hotel-to-hotel buses. Disney Springs resort access may require a booking. Service varies by date, weather and operating hours; water parks may be closed. Additional walking paths, alternative routes, exact restaurant land locations, car/rideshare options and live status can be added later.

## Sources

- Disney hotel directory: https://disneyworld.disney.go.com/resorts/
- Disney dining directory: https://disneyworld.disney.go.com/dining/
- Disney price-band definitions: https://disneyworld.disney.go.com/faq/restaurants/dining-price-ranges/
- Universal hotel overview: https://www.universalorlando.com/web/en/us/places-to-stay/hotels/at-a-glance/hotels-overview
- Universal Epic Universe dining: https://www.universalorlando.com/web/en/us/theme-parks/epic-universe/dining
- Universal CityWalk: https://www.universalorlando.com/web/en/us/theme-parks/citywalk
- Universal dining: https://www.universalorlando.com/web/en/us/things-to-do/dining
- Disney transport sources listed in the transport page and data module.
