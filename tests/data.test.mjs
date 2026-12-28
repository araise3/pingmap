import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { OTHER_COUNTRY, parseCsv, parseFormDate, parseOtherPings, pingQuestion, FORM_QUESTIONS } from '../scripts/form.mjs';
import { canonicalObservations, canonicalServers, diffMarkdown, distanceKm, serialize, serversIn, toCsv, validateObservations, validateServers } from '../scripts/lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = name => JSON.parse(readFileSync(join(root, name), 'utf8'));
const servers = read('servers.json');
const countries = read('countries.json');
const states = read('states.json');
const pings = (base = 20, region = 'eu') => Object.fromEntries(serversIn(servers, region).map((server, i) => [server.id, base + i]));
const reading = (id, coords, extra = {}) => ({
  id, region: 'eu', city: id, country: 'AUT', state: null, coords, date: '2026-12-01', countryReference: false,
  pings: pings(), otherPings: {}, isp: null, notes: null, ...extra,
});
const naReading = (id, coords, extra = {}) => reading(id, coords, {
  region: 'na', country: 'USA', state: 'US-TX', pings: pings(20, 'na'), ...extra,
});
const check = (list, options) => validateObservations(list, servers, { countries, states, today: '2026-12-05', ...options });

test('the committed data is valid and canonical', () => {
  const observations = read('observations.json');
  assert.deepEqual(validateServers(servers), []);
  assert.deepEqual(check(observations, { today: undefined }), []);
  assert.equal(serialize(canonicalServers(servers)), readFileSync(join(root, 'servers.json'), 'utf8').replace(/\r\n/g, '\n'));
  assert.equal(serialize(canonicalObservations(observations, servers)), readFileSync(join(root, 'observations.json'), 'utf8').replace(/\r\n/g, '\n'));
  // Every country, state or province with readings has one the map shows.
  const places = list => new Set(list.map(observation => observation.state || observation.country));
  assert.deepEqual(places(observations.filter(observation => observation.countryReference)), places(observations));
});

test('readings need every server, whole-ms pings and a sane place and date', () => {
  const { riyadh, ...noRiyadh } = pings();
  const cases = [
    [reading('a', [16.37, 48.2], { pings: noRiyadh }), 'missing riyadh'],
    [reading('a', [16.37, 48.2], { pings: { ...pings(), frankfurt: 12.5 } }), 'whole number'],
    [reading('a', [16.37, 48.2], { pings: { ...pings(), mumbai: 150 } }), 'unknown server "mumbai"'],
    [reading('a', [48.2, 16.37, 1]), '[longitude, latitude]'],
    [reading('a', [16.3738123, 48.2]), 'at most 4 decimals'],
    [reading('a', [200, 48.2]), 'out of range'],
    [reading('a', [16.37, 48.2], { date: '2026-12-06' }), 'in the future'],
    [reading('a', [16.37, 48.2], { date: '1/12/2026' }), 'YYYY-MM-DD'],
    [reading('a', [16.37, 48.2], { country: 'XYZ' }), 'not in countries.json'],
    [reading('A b', [16.37, 48.2]), 'lower-case letters'],
    [reading('a', [16.37, 48.2], { otherPings: { Mumbai: 'fast' } }), 'other ping to Mumbai'],
    [reading('a', [16.37, 48.2], { riotId: 'x#1' }), 'unknown field "riotId"'],
  ];
  for (const [entry, message] of cases) {
    const errors = check([entry]);
    assert.ok(errors.some(error => error.includes(message)), `${message}: ${errors.join(' | ')}`);
  }
});

test('North American, Korean and Brazilian readings name a state or province, and every region uses its own servers', () => {
  assert.deepEqual(check([naReading('dallas', [-96.797, 32.7767])]), []);
  assert.deepEqual(check([naReading('toronto', [-79.3832, 43.6532], { country: 'CAN', state: 'CA-ON' })]), []);
  assert.deepEqual(check([
    reading('tokyo', [139.6917, 35.6895], { region: 'ap', country: 'JPN', pings: pings(20, 'ap') }),
    reading('busan', [129.0756, 35.1796], { region: 'kr', country: 'KOR', state: 'KR-26', pings: pings(20, 'kr') }),
    reading('rio', [-43.1729, -22.9068], { region: 'br', country: 'BRA', state: 'BR-RJ', pings: pings(20, 'br') }),
    reading('lima', [-77.0428, -12.0464], { region: 'latam', country: 'PER', pings: pings(20, 'latam') }),
  ]), []);
  const cases = [
    [naReading('a', [-96.797, 32.7767], { pings: pings() }), 'unknown server "frankfurt". Servers in na'],
    [naReading('a', [-96.797, 32.7767], { state: null }), 'state or province code'],
    [naReading('a', [-96.797, 32.7767], { state: 'US-ZZ' }), 'not in states.json'],
    [naReading('a', [-96.797, 32.7767], { state: 'CA-ON' }), 'is in CAN, not USA'],
    [naReading('a', [-96.797, 32.7767], { country: 'DEU' }), 'DEU is in region "eu"'],
    [naReading('a', [-96.797, 32.7767], { region: 'cn' }), '"region" must be one of eu, na, ap, kr, br, latam'],
    [reading('a', [139.6917, 35.6895], { region: 'ap', country: 'JPN', state: 'JP-13', pings: pings(20, 'ap') }), 'must be null in ap'],
    [reading('a', [-46.6333, -23.5505], { region: 'br', country: 'BRA', pings: pings(20, 'br') }), 'state or province code'],
    [reading('a', [-46.6333, -23.5505], { region: 'latam', country: 'BRA', pings: pings(20, 'latam') }), 'BRA is in region "br"'],
    [reading('a', [16.37, 48.2], { state: 'US-TX' }), 'must be null in eu; only na, kr, br have states'],
  ];
  for (const [entry, message] of cases) {
    const errors = check([entry]);
    assert.ok(errors.some(error => error.includes(message)), `${message}: ${errors.join(' | ')}`);
  }
  // Each state can have its own reference reading; a country cannot.
  const reference = { countryReference: true };
  assert.deepEqual(check([naReading('dallas', [-96.797, 32.7767], reference), naReading('denver', [-104.9903, 39.7392], { ...reference, state: 'US-CO' })]), []);
  assert.ok(check([naReading('dallas', [-96.797, 32.7767], reference), naReading('houston', [-95.3698, 29.7604], reference)])
    .some(error => error.includes('US-TX already has a country reference')));
});

test('gaining the region and state fields is not a changed reading', () => {
  const old = reading('vienna', [16.3738, 48.2082]);
  delete old.region;
  delete old.state;
  const oldServers = servers.map(({ region, ...server }) => server);
  assert.equal(diffMarkdown({ servers: oldServers, observations: [old] }, { servers, observations: [reading('vienna', [16.3738, 48.2082])] }), 'No data changes.');
});

test('readings cannot share an id, a spot, or a country reference', () => {
  const errors = check([
    reading('vienna', [16.3738, 48.2082], { countryReference: true }),
    reading('vienna', [14.2858, 48.3069]),
    reading('linz', [14.29, 48.31], { countryReference: true }),
  ]);
  assert.ok(errors.some(error => error.includes('id "vienna" is used twice')));
  assert.ok(errors.some(error => error.includes('within 10 km')));
  assert.ok(errors.some(error => error.includes('already has a country reference')));
  assert.ok(Math.abs(distanceKm([13.405, 52.52], [-0.1276, 51.5072]) - 932) < 5, 'Berlin to London is about 930 km');
});

test('the CSV and the release diff describe the readings', () => {
  const before = { servers, observations: [reading('vienna', [16.3738, 48.2082]), reading('linz', [14.2858, 48.3069])] };
  const after = { servers, observations: [
    { ...before.observations[0], pings: { ...pings(), frankfurt: 99 }, isp: 'A1' },
    reading('graz', [15.4395, 47.0707], { date: null }),
  ] };
  const notes = diffMarkdown(before, after);
  assert.match(notes, /### Added readings \(1\)\n\n- graz \(AUT\)/);
  assert.match(notes, /### Removed readings \(1\)\n\n- linz \(AUT, 2026-12-01\)/);
  assert.match(notes, /- vienna: isp null → "A1"; Frankfurt 20 → 99 ms/);
  assert.equal(diffMarkdown(before, before), 'No data changes.');
  const csv = toCsv(servers, [reading('vienna', [16.3738, 48.2082], { otherPings: { Mumbai: 150, Tokyo: 250 }, notes: 'a, "b"' })]).trim().split('\n');
  assert.equal(csv.length, 2);
  assert.match(csv[0], /^id,region,city,country,state,/);
  assert.match(csv[1], /^vienna,eu,vienna,AUT,,/);
  assert.ok(csv[1].endsWith(`${','.repeat(servers.length - serversIn(servers, 'eu').length)}Mumbai 150; Tokyo 250,"a, ""b"""`));
});

test('form exports parse quoted CSV, local dates and free-text other pings', () => {
  assert.deepEqual(parseCsv('a,"b, c","d ""e"""\r\n1,"two\nlines",3\n'), [['a', 'b, c', 'd "e"'], ['1', 'two\nlines', '3']]);
  assert.deepEqual(parseFormDate('2026-12-01'), { date: '2026-12-01', guessed: false });
  assert.deepEqual(parseFormDate('1.12.2026'), { date: '2026-12-01', guessed: false });
  assert.deepEqual(parseFormDate('12/1/2026'), { date: '2026-12-01', guessed: true });
  assert.deepEqual(parseFormDate('12/31/2026'), { date: '2026-12-31', guessed: false });
  assert.deepEqual(parseFormDate('soon'), { date: null, guessed: false });
  assert.deepEqual(parseOtherPings('Mumbai 151, Cape Town: 181ms; Tokyo - 329'), { Mumbai: 151, 'Cape Town': 181, Tokyo: 329 });
});

test('the importer adds a form answer as a reading and keeps private fields out', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ping-import-'));
  try {
    for (const name of ['servers.json', 'observations.json', 'countries.json', 'states.json', 'scripts']) cpSync(join(root, name), join(dir, name), { recursive: true });
    const header = ['Timestamp', FORM_QUESTIONS.city, FORM_QUESTIONS.country, FORM_QUESTIONS.date, ...serversIn(servers, 'eu').map(pingQuestion),
      FORM_QUESTIONS.isp, FORM_QUESTIONS.otherPings, FORM_QUESTIONS.screenshot, FORM_QUESTIONS.notes];
    const row = ['2026/12/02 10:00:00', 'Wien', 'Austria', '1.12.2026', ...serversIn(servers, 'eu').map((_, i) => String(20 + i)),
      'A1 Telekom', 'Mumbai 140', 'https://example.com/shot.png', 'my discord is someone'];
    const other = ['2026/12/02 11:00:00', 'Somewhere', OTHER_COUNTRY, '2026-12-01', ...serversIn(servers, 'eu').map(() => '30'), '', '', '', ''];
    const csv = join(dir, 'responses.csv');
    writeFileSync(csv, [header, row, other].map(cells => cells.map(cell => `"${cell}"`).join(',')).join('\n'));
    const run = (...args) => execFileSync(process.execPath, [join(dir, 'scripts', 'import-form.mjs'), csv, ...args], { encoding: 'utf8', stdio: 'pipe' });

    assert.match(run(), /1\. Wien, Austria \(1\.12\.2026\)\n2\. Somewhere/);
    assert.throws(() => run('--row', '1'), /Pass --coords/);
    assert.throws(() => run('--row', '2', '--coords', '10,50'), /The answer says Other/);
    const output = run('--row', '1', '--coords', '16.3738,48.2082', '--id', 'vienna');
    assert.match(output, /Screenshot to check \(not stored\): https:\/\/example\.com\/shot\.png/);
    assert.match(output, /Their note \(not stored\): my discord is someone/);

    const saved = JSON.parse(readFileSync(join(dir, 'observations.json'), 'utf8'));
    const added = saved.at(-1);
    assert.deepEqual(added, {
      id: 'vienna', region: 'eu', city: 'Wien', country: 'AUT', state: null, coords: [16.3738, 48.2082], date: '2026-12-01', countryReference: true,
      pings: pings(), otherPings: { Mumbai: 140 }, isp: 'A1 Telekom', notes: null,
    });
    assert.doesNotMatch(readFileSync(join(dir, 'observations.json'), 'utf8'), /example\.com|discord/);
    execFileSync(process.execPath, [join(dir, 'scripts', 'check.mjs')], { stdio: 'pipe' });
    assert.throws(() => run('--row', '1', '--coords', '16.3738,48.2082', '--id', 'vienna'), /already a reading with id "vienna"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
