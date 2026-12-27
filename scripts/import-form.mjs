// Turns one Google Form answer into a reading in observations.json.
//
//   node scripts/import-form.mjs <responses.csv>
//       lists the answers in the CSV export (Responses → Download responses)
//   node scripts/import-form.mjs <responses.csv> --row <n> --coords <lon,lat>
//       adds answer n as a new reading
//
// Options for adding:
//   --coords lon,lat   the city's coordinates, longitude first, at most 4
//                      decimals (look the city up on a map; never an address)
//   --id slug          the reading's id (default: the city's name)
//   --country CODE     three-letter code, needed when the answer says Other
//   --date YYYY-MM-DD  overrides the answered date
//   --reference        make it its country's reference reading even if the
//                      country already has one (that one stops being it)
//   --dry-run          print the reading without writing it
//
// The form asks for the EU servers, so it only adds EU readings. North American
// readings come from issues and pull requests.
//
// The screenshot link and the free-text note are printed for checking and
// never stored: the form promises they stay private. The provider is stored.

import { readFile, writeFile } from 'node:fs/promises';
import { dataFile, readData } from './data.mjs';
import { FORM_QUESTIONS, OTHER_COUNTRY, parseCsv, parseFormDate, parseOtherPings, pingQuestion } from './form.mjs';
import { canonicalObservations, serialize, serversIn, slugify, validateObservations } from './lib.mjs';

const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? null : args[index + 1];
};
const flag = name => args.includes(`--${name}`);
const csvPath = args.find((arg, index) => !arg.startsWith('--') && !args[index - 1]?.startsWith('--'));
const fail = message => {
  console.error(message);
  process.exit(1);
};
if (!csvPath) fail('Usage: node scripts/import-form.mjs <responses.csv> [--row n --coords lon,lat]');

const { servers, observations, countries, states } = await readData();
const formServers = serversIn(servers.value, 'eu');
const [header, ...answers] = parseCsv((await readFile(csvPath, 'utf8')).replace(/^﻿/, ''));
const column = title => {
  const index = header.findIndex(cell => cell.trim().toLowerCase() === title.toLowerCase());
  return index;
};
const required = [FORM_QUESTIONS.city, FORM_QUESTIONS.country, FORM_QUESTIONS.date, ...formServers.map(pingQuestion)];
const missing = required.filter(title => column(title) === -1);
if (missing.length) fail(`The CSV has no column for: ${missing.join(', ')}. Was it exported from the ping map form?`);
const cell = (answer, title) => (column(title) === -1 ? '' : (answer[column(title)] || '').trim());

const rowOption = option('row');
if (!rowOption) {
  answers.forEach((answer, index) => {
    console.log(`${index + 1}. ${cell(answer, FORM_QUESTIONS.city)}, ${cell(answer, FORM_QUESTIONS.country)} (${cell(answer, FORM_QUESTIONS.date) || 'no date'})`);
  });
  console.log(`\nAdd one with: node scripts/import-form.mjs ${csvPath} --row <n> --coords <lon,lat>`);
  process.exit(0);
}
const answer = answers[Number(rowOption) - 1];
if (!answer) fail(`There is no answer ${rowOption}; the CSV has ${answers.length}.`);

const city = cell(answer, FORM_QUESTIONS.city);
const countryAnswer = cell(answer, FORM_QUESTIONS.country);
const country = option('country')?.toUpperCase()
  || countries.value.find(entry => entry.name.toLowerCase() === countryAnswer.toLowerCase())?.code;
if (!country) {
  fail(`${countryAnswer === OTHER_COUNTRY ? 'The answer says Other' : `"${countryAnswer}" is not a country in countries.json`}. Pass --country with a three-letter code.`);
}

const coordsText = option('coords');
if (!coordsText) fail(`Pass --coords lon,lat for ${city}, ${countryAnswer} (longitude first, the city centre, at most 4 decimals).`);
const coords = coordsText.split(',').map(Number);

const parsedDate = option('date') ? { date: option('date'), guessed: false } : parseFormDate(cell(answer, FORM_QUESTIONS.date));
if (!parsedDate.date) fail(`Could not read the date "${cell(answer, FORM_QUESTIONS.date)}". Pass --date YYYY-MM-DD.`);
if (parsedDate.guessed) console.warn(`Read "${cell(answer, FORM_QUESTIONS.date)}" as ${parsedDate.date} (month first). Pass --date if that is wrong.`);

const pings = {};
for (const server of formServers) {
  const text = cell(answer, pingQuestion(server)).replace(/\s*ms$/i, '');
  pings[server.id] = /^\d+$/.test(text) ? Number(text) : text;
}
const id = option('id') || slugify(city);
if (observations.value.some(entry => entry.id === id)) {
  fail(`There is already a reading with id "${id}". Choose another with --id, or edit that reading by hand if this one replaces it.`);
}
const hasReference = observations.value.some(entry => entry.country === country && entry.countryReference);
if (flag('reference')) for (const entry of observations.value) if (entry.country === country) entry.countryReference = false;
const reading = {
  id,
  region: 'eu',
  city,
  country,
  state: null,
  coords,
  date: parsedDate.date,
  countryReference: flag('reference') || !hasReference,
  pings,
  otherPings: parseOtherPings(cell(answer, FORM_QUESTIONS.otherPings)),
  isp: cell(answer, FORM_QUESTIONS.isp) || null,
  // Free text from the form stays private; add a note by hand if one is needed.
  notes: null,
};

const next = [...observations.value, reading];
const errors = validateObservations(next, servers.value, { countries: countries.value, states: states.value });
if (errors.length) fail(`This answer would make the data invalid:\n${errors.map(error => `  - ${error}`).join('\n')}`);

console.log(JSON.stringify(reading, null, 2));
const screenshot = cell(answer, FORM_QUESTIONS.screenshot);
console.log(screenshot ? `Screenshot to check (not stored): ${screenshot}` : 'No screenshot link was given.');
const notes = cell(answer, FORM_QUESTIONS.notes);
if (notes) console.log(`Their note (not stored): ${notes}`);
if (flag('dry-run')) process.exit(0);
await writeFile(dataFile('observations.json'), serialize(canonicalObservations(next, servers.value)), 'utf8');
console.log(`Added ${city} to observations.json. Review the diff, then commit.`);
