# VALORANT ping map data

Real pings from real connections to VALORANT's European and North American
servers, one reading per city, open for anyone to use.

[![Dot map of Europe and North America, coloured by the estimated ping to the nearest VALORANT server](map.svg)](https://vlravg1.pages.dev/servers)

**[Open the live ping map](https://vlravg1.pages.dev/servers)** ·
**[Add your ping](#add-your-ping)** ·
**[Download the data](#download)**

The colours are estimates worked out from the readings. Only the white dots
were measured.

## Explore the readings

<!-- count:start -->
**9 cities measured so far**: 7 in Europe, 2 in North America.
<!-- count:end -->
Click a pin for that city's ping to every server. A blue circle with a number is
several cities close together: zoom in to split it.

<!-- readings:start -->
### Europe

```geojson
{
  "type": "FeatureCollection",
  "features": [
    {"type":"Feature","properties":{"City":"Berlin","Frankfurt":"13 ms","Paris":"19 ms","London":"24 ms","Warsaw":"31 ms","Stockholm":"35 ms","Istanbul":"44 ms","Madrid":"46 ms","Riyadh":"97 ms"},"geometry":{"type":"Point","coordinates":[13.405,52.52]}},
    {"type":"Feature","properties":{"City":"Tbilisi","Istanbul":"40 ms","Frankfurt":"52 ms","Paris":"59 ms","London":"63 ms","Warsaw":"68 ms","Stockholm":"74 ms","Madrid":"85 ms","Riyadh":"136 ms"},"geometry":{"type":"Point","coordinates":[44.8271,41.7151]}},
    {"type":"Feature","properties":{"City":"Helsinki","Stockholm":"15 ms","Warsaw":"28 ms","Frankfurt":"33 ms","London":"38 ms","Paris":"39 ms","Istanbul":"63 ms","Madrid":"64 ms","Riyadh":"117 ms"},"geometry":{"type":"Point","coordinates":[24.9384,60.1699]}},
    {"type":"Feature","properties":{"City":"Luton","London":"8 ms","Paris":"13 ms","Frankfurt":"17 ms","Stockholm":"34 ms","Warsaw":"37 ms","Madrid":"40 ms","Istanbul":"49 ms","Riyadh":"104 ms"},"geometry":{"type":"Point","coordinates":[-0.4175,51.8787]}},
    {"type":"Feature","properties":{"City":"Jerez","Madrid":"19 ms","Paris":"34 ms","London":"41 ms","Frankfurt":"42 ms","Warsaw":"59 ms","Stockholm":"60 ms","Istanbul":"71 ms","Riyadh":"108 ms"},"geometry":{"type":"Point","coordinates":[-6.137,36.685]}},
    {"type":"Feature","properties":{"City":"Gothenburg","Stockholm":"19 ms","Warsaw":"30 ms","Frankfurt":"35 ms","London":"40 ms","Paris":"42 ms","Istanbul":"68 ms","Madrid":"68 ms","Riyadh":"119 ms"},"geometry":{"type":"Point","coordinates":[11.9746,57.7089]}},
    {"type":"Feature","properties":{"City":"Saint Petersburg","Stockholm":"23 ms","Warsaw":"33 ms","Frankfurt":"37 ms","Paris":"44 ms","London":"44 ms","Istanbul":"67 ms","Madrid":"73 ms","Riyadh":"123 ms"},"geometry":{"type":"Point","coordinates":[30.3351,59.9343]}}
  ]
}
```

<details>
<summary>Europe as a table</summary>

| City | Lowest ping | Next lowest | Taken |
| --- | --- | --- | --- |
| Berlin, Germany | Frankfurt, 13 ms | Paris, 19 ms | unknown |
| Gothenburg, Sweden | Stockholm, 19 ms | Warsaw, 30 ms | 2026-10-28 |
| Helsinki, Finland | Stockholm, 15 ms | Warsaw, 28 ms | 2026-10-14 |
| Jerez, Spain | Madrid, 19 ms | Paris, 34 ms | 2026-10-17 |
| Luton, United Kingdom | London, 8 ms | Paris, 13 ms | 2026-10-15 |
| Saint Petersburg, Russia | Stockholm, 23 ms | Warsaw, 33 ms | 2026-10-29 |
| Tbilisi, Georgia | Istanbul, 40 ms | Frankfurt, 52 ms | 2026-10-13 |

</details>

### North America

```geojson
{
  "type": "FeatureCollection",
  "features": [
    {"type":"Feature","properties":{"City":"Austin","US Central (Texas)":"7 ms","US Central (Georgia)":"17 ms","US Central (Illinois)":"26 ms","US East (N. Virginia)":"28 ms","US West (N. California)":"39 ms","US West (Oregon)":"54 ms"},"geometry":{"type":"Point","coordinates":[-97.7431,30.2672]}},
    {"type":"Feature","properties":{"City":"Dallas","US Central (Texas)":"3 ms","US Central (Georgia)":"20 ms","US Central (Illinois)":"22 ms","US East (N. Virginia)":"32 ms","US West (N. California)":"36 ms","US West (Oregon)":"49 ms"},"geometry":{"type":"Point","coordinates":[-96.797,32.7767]}}
  ]
}
```

<details>
<summary>North America as a table</summary>

| City | Lowest ping | Next lowest | Taken |
| --- | --- | --- | --- |
| Austin, Texas | US Central (Texas), 7 ms | US Central (Georgia), 17 ms | 2026-12-27 |
| Dallas, Texas | US Central (Texas), 3 ms | US Central (Georgia), 20 ms | 2026-12-28 |

</details>
<!-- readings:end -->

The maps and tables on this page redraw themselves whenever a reading is added.

## Add your ping

The more cities, the better the map, and North America needs them most. It
takes about a minute:

1. Turn off any VPN or ping booster, such as ExitLag.
2. In VALORANT's lobby, open the signal bars icon above the player cards. The
   list shows your ping to each server.
3. **Europe**: fill in the [ping form](https://docs.google.com/forms/d/e/1FAIpQLSe9_NRhcOabPLSbwXg30tu5zTZ4s6TC-GrlKBsIVCbizl2NWw/viewform), no account needed.
   **North America**: open an [NA reading issue](../../issues/new?template=add-na-reading.yml).

On GitHub you can also open an
[EU reading issue](../../issues/new?template=add-reading.yml) or a pull request;
see [CONTRIBUTING.md](CONTRIBUTING.md).

## Download

Every change gets a dated release. These links always point to the newest one:

- JSON: https://github.com/araise3/valorant-ping-map-data/releases/latest/download/ping-map-data.json
- CSV: https://github.com/araise3/valorant-ping-map-data/releases/latest/download/observations.csv

Older versions and what changed in each are on the
[releases page](https://github.com/araise3/valorant-ping-map-data/releases).

## Format

- [`servers.json`](servers.json): the servers, with an `id`, `region` (`eu` or
  `na`), `name`, `country` and `coords` (`[longitude, latitude]` of the city, not the datacenter).
- [`observations.json`](observations.json): the readings, newest last.

```json
{
  "id": "helsinki",
  "region": "eu",
  "city": "Helsinki",
  "country": "FIN",
  "state": null,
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
| `region` | `eu` or `na`: whose servers the reading has. |
| `city`, `country` | Where the reading was taken. `country` is a three-letter code from [`countries.json`](countries.json), the countries the map covers. |
| `state` | In North America, the state or province, a code from [`states.json`](states.json) such as `US-TX`; `null` elsewhere. |
| `coords` | The city centre, `[longitude, latitude]`, at most 4 decimals. Never an address. |
| `date` | When the reading was taken (`YYYY-MM-DD`), or `null` when unknown. |
| `countryReference` | The map shows this reading when someone picks the country, or in North America the state or province. At most one for each. |
| `pings` | Milliseconds to every server of the region in `servers.json`, as the game showed them. |
| `otherPings` | Optional readings to servers outside the map, by name. |
| `isp` | The internet provider, when the contributor gave it. |
| `notes` | Anything a maintainer added. |

Readings are at least 10 km apart; a newer reading from the same city replaces
the older one.

The release `ping-map-data.json` holds `version`, `serverCount`,
`observationCount`, `servers` and `observations`. The CSV has one row per
reading and one `<server>_ms` column per server, empty for the other region's
servers. Releases before the NA servers have no `region` or `state`.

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
