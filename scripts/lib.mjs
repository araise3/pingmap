// Shared helpers for checking, formatting and building the ping data.
// No dependencies: Node 20 or newer is enough.

export const REGION_NAMES = { eu: 'Europe', na: 'North America', ap: 'Asia Pacific', kr: 'Korea', br: 'Brazil', latam: 'Latin America' };
export const REGIONS = Object.keys(REGION_NAMES);
// Regions whose readings also name a state or province.
export const STATE_REGIONS = ['na', 'kr', 'br'];
export const OBSERVATION_KEYS = ['id', 'region', 'city', 'country', 'state', 'coords', 'date', 'countryReference', 'pings', 'otherPings', 'isp', 'notes'];
export const SERVER_KEYS = ['id', 'region', 'name', 'country', 'coords'];
// Two readings closer than this would sit on top of each other on the map
// (the map's estimate is exact at every observed point).
export const MIN_SEPARATION_KM = 10;
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COUNTRY_RE = /^[A-Z]{3}$/;
// A reading only has pings to the servers of its own region.
export const serversIn = (servers, region) => servers.filter(server => server.region === region);
const STATE_RE = /^[A-Z]{2}-[A-Z0-9]{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EARTH_KM = 6371;

export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export const slugify = text => String(text).normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const isPing = value => Number.isInteger(value) && value >= 1 && value <= 999;
const decimals = value => (String(value).split('.')[1] || '').length;

function checkCoords(coords, where, errors) {
  if (!Array.isArray(coords) || coords.length !== 2 || !coords.every(Number.isFinite)) {
    errors.push(`${where}: "coords" must be [longitude, latitude].`);
    return false;
  }
  const [lon, lat] = coords;
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
    errors.push(`${where}: "coords" ${JSON.stringify(coords)} is out of range; longitude comes first.`);
    return false;
  }
  if (coords.some(value => decimals(value) > 4)) {
    errors.push(`${where}: "coords" may have at most 4 decimals (about 10 m); use the city centre, not an address.`);
  }
  return true;
}

function checkKeys(value, allowed, where, errors) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${where}: unknown field "${key}". Allowed: ${allowed.join(', ')}.`);
  }
  for (const key of allowed) {
    if (!(key in value)) errors.push(`${where}: missing field "${key}" (use null or {} when empty).`);
  }
}

export function validateServers(servers) {
  const errors = [];
  if (!Array.isArray(servers) || !servers.length) return ['servers.json must be a non-empty array.'];
  const ids = new Set();
  servers.forEach((server, index) => {
    const where = `Server ${index + 1}${server?.id ? ` (${server.id})` : ''}`;
    if (!server || typeof server !== 'object') return errors.push(`${where}: must be an object.`);
    checkKeys(server, SERVER_KEYS, where, errors);
    if (!ID_RE.test(server.id || '')) errors.push(`${where}: "id" must be lower-case letters, digits and dashes.`);
    else if (ids.has(server.id)) errors.push(`${where}: id "${server.id}" is used twice.`);
    else ids.add(server.id);
    if (!REGIONS.includes(server.region)) errors.push(`${where}: "region" must be one of ${REGIONS.join(', ')}.`);
    for (const key of ['name', 'country']) {
      if (typeof server[key] !== 'string' || !server[key].trim()) errors.push(`${where}: "${key}" must be a non-empty string.`);
    }
    checkCoords(server.coords, where, errors);
  });
  return errors;
}

// Returns human-readable problems; empty means the data is valid.
export function validateObservations(observations, servers, { countries = null, states = null, today = new Date().toISOString().slice(0, 10) } = {}) {
  const errors = [];
  if (!Array.isArray(observations)) return ['observations.json must be a JSON array.'];
  const countryRegions = countries ? new Map(countries.map(country => [country.code, country.region])) : null;
  const stateCountries = states ? new Map(states.map(state => [state.code, state.country])) : null;
  const ids = new Set();
  const placed = [];
  const referenceFor = new Map();

  observations.forEach((observation, index) => {
    const where = `Observation ${index + 1}${observation?.id ? ` (${observation.id})` : ''}`;
    if (!observation || typeof observation !== 'object' || Array.isArray(observation)) {
      errors.push(`${where}: must be an object.`);
      return;
    }
    checkKeys(observation, OBSERVATION_KEYS, where, errors);
    const { id, region, city, country, state, coords, date, countryReference, pings, otherPings, isp, notes } = observation;

    if (!ID_RE.test(id || '')) errors.push(`${where}: "id" must be lower-case letters, digits and dashes, like "saint-petersburg".`);
    else if (ids.has(id)) errors.push(`${where}: id "${id}" is used twice.`);
    else ids.add(id);
    const knownRegion = REGIONS.includes(region);
    if (!knownRegion) errors.push(`${where}: "region" must be one of ${REGIONS.join(', ')}.`);
    if (typeof city !== 'string' || !city.trim() || city !== city.trim()) errors.push(`${where}: "city" must be a non-empty string without surrounding spaces.`);
    if (!COUNTRY_RE.test(country || '')) errors.push(`${where}: "country" must be a three-letter code like "DEU".`);
    else if (countryRegions && !countryRegions.has(country)) errors.push(`${where}: country "${country}" is not in countries.json.`);
    else if (countryRegions && knownRegion && countryRegions.get(country) !== region) errors.push(`${where}: ${country} is in region "${countryRegions.get(country)}", not "${region}".`);
    if (STATE_REGIONS.includes(region)) {
      if (typeof state !== 'string' || !STATE_RE.test(state)) errors.push(`${where}: "state" must be a state or province code like "US-TX", "BR-SP" or "KR-26".`);
      else if (stateCountries && !stateCountries.has(state)) errors.push(`${where}: state "${state}" is not in states.json.`);
      else if (stateCountries && stateCountries.get(state) !== country) errors.push(`${where}: state "${state}" is in ${stateCountries.get(state)}, not ${country}.`);
    } else if (state !== null) errors.push(`${where}: "state" must be null in ${region}; only ${STATE_REGIONS.join(', ')} have states.`);

    if (checkCoords(coords, where, errors)) {
      const near = placed.find(other => distanceKm(other.coords, coords) < MIN_SEPARATION_KM);
      if (near) errors.push(`${where}: within ${MIN_SEPARATION_KM} km of ${near.where}. Readings from one city replace each other; update that entry instead.`);
      placed.push({ coords, where });
    }

    if (date !== null && (typeof date !== 'string' || !DATE_RE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)))) {
      errors.push(`${where}: "date" must be YYYY-MM-DD or null.`);
    } else if (date && date > today) {
      errors.push(`${where}: "date" ${date} is in the future.`);
    }

    if (typeof countryReference !== 'boolean') errors.push(`${where}: "countryReference" must be true or false.`);
    else if (countryReference && COUNTRY_RE.test(country || '')) {
      // People pick a state or province in some regions, a country elsewhere.
      const place = STATE_REGIONS.includes(region) ? state : country;
      if (referenceFor.has(place)) errors.push(`${where}: ${place} already has a country reference (${referenceFor.get(place)}); only one observation per country, state or province can be.`);
      else referenceFor.set(place, where);
    }

    const serverIds = serversIn(servers, region).map(server => server.id);
    if (!pings || typeof pings !== 'object' || Array.isArray(pings)) {
      errors.push(`${where}: "pings" must be an object with one value per server.`);
    } else {
      for (const key of Object.keys(pings)) {
        if (!serverIds.includes(key)) errors.push(`${where}: "pings" has unknown server "${key}". Servers in ${region}: ${serverIds.join(', ')}.`);
      }
      for (const serverId of serverIds) {
        if (!(serverId in pings)) errors.push(`${where}: "pings" is missing ${serverId}. Every reading needs all ${serverIds.length} servers of its region.`);
        else if (!isPing(pings[serverId])) errors.push(`${where}: ping to ${serverId} must be a whole number of ms from 1 to 999.`);
      }
    }
    if (!otherPings || typeof otherPings !== 'object' || Array.isArray(otherPings)) {
      errors.push(`${where}: "otherPings" must be an object (use {} when empty).`);
    } else {
      for (const [name, value] of Object.entries(otherPings)) {
        if (!name.trim()) errors.push(`${where}: "otherPings" has an empty server name.`);
        if (!isPing(value)) errors.push(`${where}: other ping to ${name} must be a whole number of ms from 1 to 999.`);
      }
    }
    for (const [key, value] of [['isp', isp], ['notes', notes]]) {
      if (value !== null && (typeof value !== 'string' || !value.trim())) errors.push(`${where}: "${key}" must be a non-empty string or null.`);
    }
  });
  return errors;
}

// Canonical forms: keys in a fixed order, pings in servers.json order.
// Observations keep their order: new readings are appended.
export function canonicalObservations(observations, servers) {
  return observations.map(observation => {
    const out = {};
    for (const key of OBSERVATION_KEYS) out[key] = observation[key];
    out.pings = Object.fromEntries(serversIn(servers, observation.region).map(server => [server.id, observation.pings?.[server.id]]));
    return out;
  });
}

export function canonicalServers(servers) {
  return servers.map(server => Object.fromEntries(SERVER_KEYS.map(key => [key, server[key]])));
}

// Two-space JSON with coordinate pairs kept on one line.
export const serialize = value => `${JSON.stringify(value, null, 2)
  .replace(/"coords": \[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '"coords": [$1, $2]')}\n`;

export function buildDataset(servers, observations, { version = null } = {}) {
  return { version, serverCount: servers.length, observationCount: observations.length, servers, observations };
}

const csvCell = value => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// One row per observation, one column per server; servers of other regions
// are left empty.
export function toCsv(servers, observations) {
  const header = ['id', 'region', 'city', 'country', 'state', 'longitude', 'latitude', 'date', 'country_reference', 'isp',
    ...servers.map(server => `${server.id}_ms`), 'other_pings', 'notes'];
  const rows = observations.map(observation => [
    observation.id, observation.region, observation.city, observation.country, observation.state, observation.coords[0], observation.coords[1], observation.date,
    observation.countryReference, observation.isp, ...servers.map(server => observation.pings[server.id]),
    Object.entries(observation.otherPings).map(([name, ms]) => `${name} ${ms}`).join('; '), observation.notes,
  ]);
  return `${[header, ...rows].map(row => row.map(csvCell).join(',')).join('\n')}\n`;
}

export function diffMarkdown(before, after) {
  const beforeServers = new Map(before.servers.map(server => [server.id, server]));
  const afterServers = new Map(after.servers.map(server => [server.id, server]));
  const oldById = new Map(before.observations.map(observation => [observation.id, observation]));
  const newById = new Map(after.observations.map(observation => [observation.id, observation]));
  // Releases before the first regions have no region or state; gaining
  // those fields is a format change, not a changed reading.
  const differs = (old, now, key) => key in old && old[key] !== now[key];
  const label = observation => `${observation.city} (${observation.state || observation.country}${observation.date ? `, ${observation.date}` : ''})`;
  const lines = [];
  const section = (title, items) => {
    if (items.length) lines.push(`### ${title} (${items.length})`, '', ...items, '');
  };

  section('Added readings', after.observations.filter(observation => !oldById.has(observation.id)).map(observation => `- ${label(observation)}`));
  section('Removed readings', before.observations.filter(observation => !newById.has(observation.id)).map(observation => `- ${label(observation)}`));
  const changed = [];
  for (const observation of after.observations) {
    const old = oldById.get(observation.id);
    if (!old) continue;
    const notes = [];
    for (const key of ['region', 'city', 'country', 'state', 'date', 'isp', 'notes', 'countryReference']) {
      if (differs(old, observation, key)) notes.push(`${key} ${JSON.stringify(old[key])} → ${JSON.stringify(observation[key])}`);
    }
    if (old.coords.join() !== observation.coords.join()) notes.push(`coords ${old.coords.join(', ')} → ${observation.coords.join(', ')}`);
    for (const id of new Set([...Object.keys(old.pings), ...Object.keys(observation.pings)])) {
      if (old.pings[id] !== observation.pings[id]) notes.push(`${afterServers.get(id)?.name || beforeServers.get(id)?.name || id} ${old.pings[id] ?? '–'} → ${observation.pings[id] ?? '–'} ms`);
    }
    if (JSON.stringify(old.otherPings) !== JSON.stringify(observation.otherPings)) notes.push('other pings changed');
    if (notes.length) changed.push(`- ${observation.city}: ${notes.join('; ')}`);
  }
  section('Changed readings', changed);
  section('Added servers', after.servers.filter(server => !beforeServers.has(server.id)).map(server => `- ${server.name}`));
  section('Removed servers', before.servers.filter(server => !afterServers.has(server.id)).map(server => `- ${server.name}`));
  const movedServers = after.servers.filter(server => beforeServers.has(server.id)
    && Object.keys(beforeServers.get(server.id)).some(key => JSON.stringify(beforeServers.get(server.id)[key]) !== JSON.stringify(server[key]))).map(server => `- ${server.name}`);
  section('Changed servers', movedServers);
  return lines.length ? lines.join('\n').trimEnd() : 'No data changes.';
}
