# VALORANT ping map data

Real pings from real connections to VALORANT's servers in every region, one
reading per city, open for anyone to use.

[![Dot map of the world, coloured by the estimated ping to the nearest VALORANT server](map.svg)](https://vlravg1.pages.dev/servers)

**[Open the live ping map](https://vlravg1.pages.dev/servers)** ·
**[Add your ping](#add-your-ping)** ·
**[Download the data](#download)**

The colours are estimates worked out from the readings. Only the white dots
were measured. Grey land has no map yet. Where a region has no readings, its
colours come from distance alone and can be well off.

## The ping map

<!-- count:start -->
**9 cities measured so far**: 7 in Europe, 2 in North America. Nobody has sent one from Asia Pacific, Korea, Brazil, or Latin America yet.
<!-- count:end -->
Each picture shows the ping to one server: the coloured dots are measured
cities, and the lines are estimates 10 ms apart. Open the
[live map](https://vlravg1.pages.dev/servers) to pick any server or city.

<!-- readings:start -->
### Europe

[![Ping map of Europe, with 7 measured cities](screenshots/europe.png)](https://vlravg1.pages.dev/servers)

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

[![Ping map of North America, with 2 measured cities](screenshots/north-america.png)](https://vlravg1.pages.dev/servers)

<details>
<summary>North America as a table</summary>

| City | Lowest ping | Next lowest | Taken |
| --- | --- | --- | --- |
| Austin, Texas | US Central (Texas), 7 ms | US Central (Georgia), 17 ms | 2026-12-27 |
| Dallas, Texas | US Central (Texas), 3 ms | US Central (Georgia), 20 ms | 2026-12-28 |

</details>
<!-- readings:end -->

The pictures and tables on this page update themselves whenever a reading is
added.

## Add your ping

The more cities, the better the map. Asia Pacific, Korea, Brazil and Latin
America need them most: they have none yet. It takes about a minute:

1. Turn off any VPN or ping booster, such as ExitLag.
2. In VALORANT's lobby, open the signal bars icon above the player cards. The
   list shows your ping to each server.
3. Send a screenshot of the list with the [ping form](https://tally.so/r/VpVPrj). It works for every
   region and needs no account.

On GitHub you can also open a reading issue
([EU](../../issues/new?template=add-reading.yml),
[NA](../../issues/new?template=add-na-reading.yml),
[other regions](../../issues/new?template=add-other-reading.yml)) or a pull
request; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Download

Every change gets a dated release. These links always point to the newest one:

- JSON: https://github.com/araise3/pingmap/releases/latest/download/ping-map-data.json
- CSV: https://github.com/araise3/pingmap/releases/latest/download/observations.csv

Older versions and what changed in each are on the
[releases page](https://github.com/araise3/pingmap/releases).

## Format

- [`servers.json`](servers.json): the servers, with an `id`, `region` (`eu`,
  `na`, `ap`, `kr`, `br` or `latam`), `name`, `country` and `coords` (`[longitude, latitude]` of the city, not the datacenter).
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
| `region` | `eu`, `na`, `ap` (Asia Pacific), `kr` (Korea), `br` (Brazil) or `latam` (Latin America): whose servers the reading has. |
| `city`, `country` | Where the reading was taken. `country` is a three-letter code from [`countries.json`](countries.json), the countries the map covers. |
| `state` | In North America, Korea and Brazil, the state or province, a code from [`states.json`](states.json) such as `US-TX`; `null` elsewhere. |
| `coords` | The city centre, `[longitude, latitude]`, at most 4 decimals. Never an address. |
| `date` | When the reading was taken (`YYYY-MM-DD`), or `null` when unknown. |
| `countryReference` | The map shows this reading when someone picks the country, or in North America, Korea and Brazil the state or province. At most one for each. |
| `pings` | Milliseconds to every server of the region in `servers.json`, as the game showed them. |
| `otherPings` | Optional readings to servers outside the map, by name. |
| `isp` | The internet provider, when the contributor gave it. |
| `notes` | Anything a maintainer added. |

Readings are at least 10 km apart; a newer reading from the same city replaces
the older one.

The release `ping-map-data.json` holds `version`, `serverCount`,
`observationCount`, `servers` and `observations`. The CSV has one row per
reading and one `<server>_ms` column per server, empty for the other regions'
servers. Releases before the NA servers have no `region` or `state`.

## What a reading is (and isn't)

Each reading is one connection at one moment: a single player's ping on their
provider that day. It is not an average for the city or the country, and a
neighbour on another provider can see quite different numbers. vlravg's map
interpolates between readings; its estimates elsewhere are not measurements.

## Privacy

The form asks for a screenshot of the server list, a city and a country (and a
state or province in the US and Canada), never an address, and does not collect
names or email addresses. The place, the date and the pings are published here;
the screenshot is only for the maintainer and is never published. Issues and
pull requests are public, including any screenshot in them. To remove a reading,
use the [removal form](../../issues/new?template=remove-reading.yml).

## License

The data is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
the scripts are under the MIT license. See [LICENSE](LICENSE).
VALORANT is a trademark of Riot Games. This project is not affiliated with Riot Games.
