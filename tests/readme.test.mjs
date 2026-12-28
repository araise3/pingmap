import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapGeoJson, mapSvg, nearestPing, pingColor, projection } from '../scripts/map.mjs';
import { fillReadme, readmeSections } from '../scripts/readme.mjs';

const read = name => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
const data = { servers: read('servers.json'), observations: read('observations.json'), countries: read('countries.json'), states: read('states.json') };
const land = read('scripts/land.json');
const { servers, observations } = data;

test('the estimate equals the reading in every measured city', () => {
  for (const region of ['eu', 'na']) {
    const estimate = nearestPing(servers, observations, region);
    for (const observation of observations.filter(entry => entry.region === region)) {
      assert.equal(estimate(observation.coords), Math.min(...Object.values(observation.pings)), observation.id);
    }
  }
  assert.equal(nearestPing(servers, [], 'na'), null);
});

test('the picture shows every measured city and also draws without readings', () => {
  const svg = mapSvg(land, servers, observations);
  assert.equal(svg.match(/r="6"\/>/g).length, observations.length);
  assert.doesNotMatch(svg, /NaN|undefined|null/);
  assert.doesNotMatch(mapSvg(land, servers, []), /NaN|undefined|null/);
  const { toScreen, toCoords } = projection(land);
  toCoords(toScreen([13.405, 52.52])).forEach((value, i) => assert.ok(Math.abs(value - [13.405, 52.52][i]) < 1e-9));
});

test('colours follow the legend and blend between its steps', () => {
  assert.equal(pingColor(1), '#62dfb4');
  assert.equal(pingColor(40), '#e2c06c');
  assert.equal(pingColor(500), '#dc758d');
  assert.match(pingColor(33), /^#[0-9a-f]{6}$/);
});

test('a pin lists its own region\'s servers, lowest ping first', () => {
  const pin = mapGeoJson(servers, observations).features.find(feature => feature.properties.City === 'Dallas');
  const { City, ...pings } = pin.properties;
  const values = Object.values(pings).map(value => parseInt(value, 10));
  assert.equal(values.length, servers.filter(server => server.region === 'na').length);
  assert.deepEqual(values, [...values].sort((a, b) => a - b));
});

test('a new reading reaches the README, and filling it twice changes nothing', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const dallas = observations.find(observation => observation.id === 'dallas');
  const more = { ...data, observations: [...observations, { ...dallas, id: 'x', city: 'A|B <i>', coords: [-104.9903, 39.7392] }] };
  const filled = fillReadme(readme, readmeSections(more));
  assert.ok(filled.includes(`**${observations.length + 1} cities measured so far**`));
  assert.ok(filled.includes('| A\\|B &lt;i>, Texas |'));
  assert.ok(filled.includes('"coordinates":[-104.9903,39.7392]'));
  assert.equal(fillReadme(filled, readmeSections(more)), filled);
  const maps = [...filled.matchAll(/```geojson\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]).features.length);
  assert.deepEqual(maps, ['eu', 'na'].map(region => more.observations.filter(entry => entry.region === region).length));
  assert.throws(() => fillReadme('no markers', { count: 'x' }), /count:start/);
});
