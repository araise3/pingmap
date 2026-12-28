// Redraws everything in the README that comes from the data: map.svg and the
// parts between "<!-- name:start -->" and "<!-- name:end -->". The Readme
// workflow runs it after every change to the readings.
//
//   node scripts/readme.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { dataFile, readData } from './data.mjs';
import { REGION_NAMES, serversIn } from './lib.mjs';
import { mapSvg } from './map.mjs';

// Taken by scripts/screenshots.mjs.
const SCREENSHOTS = Object.fromEntries(Object.entries(REGION_NAMES).map(([region, name]) => [region, `screenshots/${name.toLowerCase().replaceAll(' ', '-')}.png`]));
const LIVE_MAP = 'https://vlravg1.pages.dev/servers';
const cell = value => String(value).replace(/[|\\]/g, '\\$&').replace(/</g, '&lt;');
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export function readmeSections({ servers, observations, countries, states }) {
  const countryNames = new Map(countries.map(country => [country.code, country.name]));
  const stateNames = new Map(states.map(state => [state.code, state.name]));
  const inRegion = region => observations.filter(observation => observation.region === region);
  const table = region => [
    '| City | Lowest ping | Next lowest | Taken |',
    '| --- | --- | --- | --- |',
    ...inRegion(region).sort((a, b) => a.city.localeCompare(b.city, 'en')).map(observation => {
      const place = stateNames.get(observation.state) || countryNames.get(observation.country) || observation.country;
      const best = serversIn(servers, region).map(server => [server.name, observation.pings[server.id]]).sort((a, b) => a[1] - b[1]);
      const ping = entry => (entry ? `${cell(entry[0])}, ${entry[1]} ms` : '');
      return `| ${cell(observation.city)}, ${cell(place)} | ${ping(best[0])} | ${ping(best[1])} | ${observation.date || 'unknown'} |`;
    }),
  ].join('\n');
  const regions = Object.keys(REGION_NAMES).filter(region => inRegion(region).length);
  const waiting = Object.keys(REGION_NAMES).filter(region => !regions.includes(region)).map(region => REGION_NAMES[region]);
  const screenshot = region => `[![Ping map of ${REGION_NAMES[region]}, with ${plural(inRegion(region).length, 'measured city', 'measured cities')}](${SCREENSHOTS[region]})](${LIVE_MAP})`;
  return {
    count: `**${plural(observations.length, 'city', 'cities')} measured so far**: ${regions.map(region => `${inRegion(region).length} in ${REGION_NAMES[region]}`).join(', ')}.${waiting.length ? ` Nobody has sent one from ${new Intl.ListFormat('en', { type: 'disjunction' }).format(waiting)} yet.` : ''}`,
    readings: regions.map(region => [
      `### ${REGION_NAMES[region]}`, '', screenshot(region), '',
      '<details>', `<summary>${REGION_NAMES[region]} as a table</summary>`, '', table(region), '', '</details>',
    ].join('\n')).join('\n\n'),
  };
}

export function fillReadme(readme, sections) {
  let text = readme;
  for (const [name, content] of Object.entries(sections)) {
    const start = `<!-- ${name}:start -->`, end = `<!-- ${name}:end -->`;
    const from = text.indexOf(start), to = text.indexOf(end);
    if (from < 0 || to < from) throw new Error(`README.md needs ${start} and, after it, ${end}.`);
    text = `${text.slice(0, from + start.length)}\n${content}\n${text.slice(to)}`;
  }
  return text;
}

if (import.meta.main ?? process.argv[1]?.endsWith('readme.mjs')) {
  const data = Object.fromEntries(Object.entries(await readData()).map(([name, { value }]) => [name, value]));
  const land = JSON.parse(await readFile(new URL('land.json', import.meta.url), 'utf8'));
  const readme = (await readFile(dataFile('README.md'), 'utf8')).replace(/\r\n/g, '\n');
  await writeFile(dataFile('README.md'), fillReadme(readme, readmeSections(data)), 'utf8');
  await writeFile(dataFile('map.svg'), mapSvg(land, data.servers, data.observations), 'utf8');
  console.log(`Updated README.md and map.svg for ${data.observations.length} readings.`);
}
