# Sources

- **Servers**: the in-game server list as of 12 Oct 2026 (Frankfurt, Paris,
  London, Warsaw, Stockholm, Istanbul, Madrid, Riyadh). Riot's support site
  also lists Bahrain; the in-game list took precedence. Coordinates are the
  cities, not datacenter addresses.
- **NA servers**: the in-game server list in a screenshot supplied on 27 Dec
  2026, matching [Riot's own list](https://support.riotgames.com/en-us/valorant/support-tools/server-select).
  Both name only the state. The cities used for the coordinates (Dallas,
  Atlanta, Chicago, Ashburn, San Jose, Portland) are assumptions: they come from
  one uncited 2023 [list](https://theglobalgaming.com/valorant/exact-server-location),
  which the only other page found naming them cites as its source.
- **Asia Pacific, Korea, Brazil and Latin America servers**: Riot's
  [server list](https://support.riotgames.com/en-us/valorant/support-tools/server-select)
  as updated on 1 Jun 2026, read on 29 Dec 2026. No in-game list has confirmed
  them yet. Coordinates are the cities, not datacenter addresses.
- **Regions of countries**: which region a country belongs to follows geography,
  not a list from Riot (Pakistan is in Asia Pacific, Puerto Rico in Latin
  America). Mainland China has its own service and is left out.
- **Austin and Dallas**: screenshots of the in-game NA server list, supplied on
  27 and 28 Dec 2026 with their origin cities. Each is one connection, dated the
  day it was supplied.
- **First seven readings** (Berlin, Tbilisi, Helsinki, Luton, Jerez,
  Gothenburg, Saint Petersburg): screenshots of the in-game server list,
  collected for vlravg's ping map from 12 to 29 Oct 2026. Each is one
  connection. The Berlin screenshot's date was not recorded. Jerez is read as
  Jerez de la Frontera. Coordinates are approximate city centres supplied with
  the screenshots' origin cities.
- **Countries** (`countries.json`): the countries vlravg's ping map draws and
  lets people pick, with its three-letter codes (`KOS` for Kosovo and `PSX`
  for Palestine are not ISO codes).
- **States and provinces** (`states.json`): ISO 3166-2 codes and names from
  Natural Earth (public domain).
- **Land dots** (`scripts/land.json`): a grid of dots over Natural Earth's 1:50m
  countries (public domain), split by region, plus land the map doesn't cover. Only `map.svg` uses it.
- Later readings come from the ping form, issues and pull requests; each
  release lists what it added.
