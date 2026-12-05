# VALORANT ping map data

Ping readings from real connections to VALORANT's EU servers, one reading per
city: what the in-game server list showed for Frankfurt, Paris, London, Warsaw,
Stockholm, Istanbul, Madrid and Riyadh. The first release has seven cities.

The readings power the ping map on [vlravg](https://vlravg1.pages.dev/servers),
which estimates the ping from anywhere in Europe and around it from these
samples.

## Add your ping

The more cities, the better the map. It takes a minute:

1. In VALORANT, open the server list next to the queue (Play, then the
   server or region selector). It shows your ping to each server.
2. Fill in the [ping form](https://docs.google.com/forms/d/e/1FAIpQLSe9_NRhcOabPLSbwXg30tu5zTZ4s6TC-GrlKBsIVCbizl2NWw/viewform) with your city and those numbers.

Or, with a GitHub account, [open an issue](../../issues/new?template=add-reading.yml)
or a pull request; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Download

Every change gets a dated release. These links always point to the newest one:

- JSON: https://github.com/araise3/valorant-ping-map-data/releases/latest/download/ping-map-data.json
- CSV: https://github.com/araise3/valorant-ping-map-data/releases/latest/download/observations.csv

Older versions and what changed in each are on the
[releases page](https://github.com/araise3/valorant-ping-map-data/releases).

## Format

- [`servers.json`](servers.json): the servers, with an `id`, `name`, `country`
  and `coords` (`[longitude, latitude]` of the city, not the datacenter).
- [`observations.json`](observations.json): the readings, newest last.

```json
{
  "id": "helsinki",
  "city": "Helsinki",
  "country": "FIN",
  "coords": [24.9384, 60.1699],
  "date": "2026-10-14",
  "countryReference": true,
  "pings": { "frankfurt": 33, "paris": 39, "london": 38, "warsaw": 28, "stockholm": 15, "istanbul": 63, "madrid": 64, "riyadh": 117 },
  "otherPings": { "Mumbai": 151, "Cape Town": 181, "Tokyo": 329 },
  "isp": null,
  "notes": null
}
```

| Field | Meaning |
| --- | --- |
| `id` | Unique, lower-case, usually the city. |
| `city`, `country` | Where the reading was taken. `country` is a three-letter code from [`countries.json`](countries.json), the countries the map covers. |
| `coords` | The city centre, `[longitude, latitude]`, at most 4 decimals. Never an address. |
| `date` | When the reading was taken (`YYYY-MM-DD`), or `null` when unknown. |
| `countryReference` | The map shows this reading when someone picks the country. At most one per country. |
| `pings` | Milliseconds to every server in `servers.json`, as the game showed them. |
| `otherPings` | Optional readings to servers outside the map, by name. |
| `isp` | The internet provider, when the contributor gave it. |
| `notes` | Anything a maintainer added. |

Readings are at least 10 km apart; a newer reading from the same city replaces
the older one.

The release `ping-map-data.json` holds `version`, `serverCount`,
`observationCount`, `servers` and `observations`. The CSV has one row per
reading and one `<server>_ms` column per server.

## What a reading is (and isn't)

Each reading is one connection at one moment: a single player's ping on their
provider that day. It is not an average for the city or the country, and a
neighbour on another provider can see quite different numbers. vlravg's map
interpolates between readings; its estimates elsewhere are not measurements.

## Privacy

The form asks for a city, never an address, and does not collect names or
email addresses. The city, country, date, pings, other pings and provider are
published here. The screenshot link and the free-text note are only for the
maintainer and are never published. To remove a reading, use the [removal
form](../../issues/new?template=remove-reading.yml) or say so in the ping form.

## License

The data is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
the scripts are under the MIT license. See [LICENSE](LICENSE).
VALORANT is a trademark of Riot Games. This project is not affiliated with Riot Games.
