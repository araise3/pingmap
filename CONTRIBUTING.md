# Contributing

## Add a reading

Pick whichever suits you:

- **[The ping form](https://tally.so/r/VpVPrj)**: a screenshot of your server list and your city, for
  every region, no account needed. A maintainer reads the pings off it and adds
  them.
- **An issue ([EU](../../issues/new?template=add-reading.yml),
  [NA](../../issues/new?template=add-na-reading.yml),
  [other regions](../../issues/new?template=add-other-reading.yml))**: the same
  questions, on GitHub.
- **A pull request**: append your reading to the end of
  [`observations.json`](observations.json) (fields in the
  [README](README.md#format)), then run `node scripts/check.mjs --fix` and
  `npm test` (Node 20 or newer, nothing to install). If you edit on github.com,
  the Check workflow runs the same check and lists your changes in its summary.

Your reading should come straight from the in-game server list, with every
server of your region on it. Readings from North America, Korea and Brazil also name their state or province
(`state`, a code from [`states.json`](states.json)). Use your city's centre for `coords`, never your address.

## Fix or remove a reading

Open a [fix](../../issues/new?template=fix-reading.yml) or
[removal](../../issues/new?template=remove-reading.yml) issue, or a pull
request. A reading you contributed comes off on request, no reason needed.

## For maintainers: adding form answers

The ping form is in the maintainer's Tally account, which alone sees its
answers. Read the pings off the screenshot, look up the city's coordinates (city
centre, longitude first, 4 decimals at most), append the reading to
`observations.json` and run `node scripts/check.mjs --fix`. Never store the
screenshot or its link.

Until 29 Dec 2026 the form was a Google Form for the EU servers, in the
maintainer's Google account. The steps below import answers from that one. It was built by a short Apps Script (`createPingForm`, in the
maintainer's Apps Script projects) so its question titles match
`scripts/form.mjs` exactly.

1. In the form, open Responses, then the menu, then **Download responses
   (.csv)**. Keep the file out of the repository (`*.csv` is ignored).
2. List the answers:

   ```sh
   node scripts/import-form.mjs responses.csv
   ```

3. Check an answer's screenshot if it has one, look up the city's coordinates
   (city centre, longitude first, 4 decimals at most), and add it:

   ```sh
   node scripts/import-form.mjs responses.csv --row 3 --coords 16.3738,48.2082
   ```

   It prints the reading, the screenshot link and the note (neither is stored),
   and appends the reading to `observations.json`. `--id`, `--country`,
   `--date`, `--reference` and `--dry-run` are explained at the top of the
   script. A city already in the data is refused: decide whether the new reading
   replaces the old one and edit that entry by hand.
4. Commit and push. The release workflow publishes a new version.

The Google Form's question titles must match `scripts/form.mjs`, which the importer
uses to find the columns. If you rename a question, rename it there too.

## The README's pictures

`map.svg` and the tables in the README are drawn from the data by
`node scripts/readme.mjs`. The screenshots, one for each region with readings, come from
`node scripts/screenshots.mjs`, which opens vlravg's ping map in Chrome with this
repository's readings. The Readme workflow runs both after every change to the
data on `main` and commits the result, so a pull request doesn't need to include
them. Edit the README outside its `<!-- name:start -->` and `<!-- name:end -->`
markers; what is between them is overwritten.

## Releases

Every push to `main` that changes `servers.json` or `observations.json`
publishes a release named after the date (`v2026.12.05`, then `v2026.12.05.2`
for a second one that day) with `ping-map-data.json`, `observations.csv` and a
list of the changes.
