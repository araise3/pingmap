// Draws the README's two maps from the readings. No dependencies.
//   mapSvg     every dot of land, coloured by the estimated ping to the
//              nearest server, with the measured cities in white
//   mapGeoJson the readings as pins for GitHub's interactive map
// The estimate is the one vlravg's ping map uses: distance, plus each reading's
// difference from it, weighted by how close the reading is.

import { distanceKm, serversIn } from './lib.mjs';

const MS_PER_KM = 0.016;
const INFLUENCE_KM = 1000;
// The legend's steps; colours between them blend.
export const SCALE = [[10, '#62dfb4'], [25, '#9ad579'], [40, '#e2c06c'], [60, '#e99a68'], [90, '#dc758d']];

const median = values => {
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Returns a function from coordinates to the lowest estimated ping (ms) to any
// server of the region, or null when the region has no readings.
export function nearestPing(servers, observations, region) {
  const readings = observations.filter(observation => observation.region === region);
  if (!readings.length) return null;
  const models = serversIn(servers, region).map(server => {
    const samples = readings.map(({ coords, pings }) => ({ coords, ms: pings[server.id], offset: pings[server.id] - distanceKm(coords, server.coords) * MS_PER_KM }));
    return { server, samples, baseline: median(samples.map(sample => sample.offset)), floor: Math.min(5, ...samples.map(sample => sample.ms)) };
  });
  const estimate = (coords, { server, samples, baseline, floor }) => {
    let correction = 0, total = 1;
    for (const sample of samples) {
      const distance = distanceKm(coords, sample.coords);
      if (distance < 1e-6) return sample.ms;
      const weight = (INFLUENCE_KM / distance) ** 2;
      correction += weight * (sample.offset - baseline);
      total += weight;
    }
    return Math.max(floor, baseline + distanceKm(coords, server.coords) * MS_PER_KM + correction / total);
  };
  return coords => Math.min(...models.map(model => estimate(coords, model)));
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export function pingColor(ms) {
  const next = SCALE.findIndex(([step]) => ms <= step);
  if (next === 0) return SCALE[0][1];
  if (next === -1) return SCALE.at(-1)[1];
  const [low, from] = SCALE[next - 1], [high, to] = SCALE[next];
  const target = rgb(to), share = (ms - low) / (high - low);
  return `#${rgb(from).map((value, i) => Math.round(value + (target[i] - value) * share).toString(16).padStart(2, '0')).join('')}`;
}

// Web Mercator, matching the grid in land.json.
export function projection({ width, height, center, scale }) {
  const y = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const middle = y(center[1]);
  return {
    toScreen: ([lon, lat]) => [width / 2 + (lon - center[0]) * Math.PI / 180 * scale, height / 2 - (y(lat) - middle) * scale],
    toCoords: ([px, py]) => [center[0] + (px - width / 2) / scale * 180 / Math.PI, Math.atan(Math.sinh(middle + (height / 2 - py) / scale)) * 180 / Math.PI],
  };
}

const round = value => Number(value.toFixed(1));

export function mapSvg(land, servers, observations) {
  const { width, height, step, rows } = land;
  const { toScreen, toCoords } = projection(land);
  const cities = observations.map(({ coords }) => toScreen(coords)).filter(([x, y]) => x > 0 && x < width && y > 0 && y < height);
  const estimates = Object.fromEntries(['eu', 'na'].map(region => [region, nearestPing(servers, observations, region)]));
  // Dots are zero-length round-capped strokes, one path per colour and size.
  const groups = new Map();
  const add = (color, size, opacity, x, y) => {
    const key = `stroke="${color}" stroke-width="${size}"${opacity < 1 ? ` opacity="${opacity}"` : ''}`;
    groups.set(key, `${groups.get(key) || ''}M${round(x)} ${round(y)}h0`);
  };
  rows.forEach((row, r) => {
    const y = (r + .5) * step * .866;
    for (const [kind, runs] of Object.entries(row)) {
      for (let i = 0; i < runs.length; i += 2) {
        for (let column = runs[i]; column < runs[i] + runs[i + 1]; column++) {
          const x = column * step + (r % 2 ? step / 2 : 0);
          if (cities.some(city => Math.hypot(city[0] - x, city[1] - y) < 9)) continue;
          const estimate = estimates[kind];
          if (!estimate) { add('#2c2c33', 3.4, 1, x, y); continue; }
          // Steps of 3 ms keep the file small and still look smooth.
          const ms = Math.round(estimate(toCoords([x, y])) / 3) * 3;
          add(pingColor(ms), round(Math.max(3.4, 6.4 - ms / 32)), round(Math.max(.4, .95 - ms / 170)), x, y);
        }
      }
    }
  });
  const dots = [...groups].map(([style, d]) => `<path ${style} d="${d}"/>`).join('\n');
  const white = cities.map(([x, y]) => `<circle cx="${round(x)}" cy="${round(y)}" r="6"/>`).join('');
  const band = 84;
  const total = height + band, middle = height + band / 2;
  const text = (x, label, anchor = 'start') => `<text x="${x}" y="${middle + 12}" text-anchor="${anchor}">${label}</text>`;
  const stops = SCALE.map(([, color], i) => `<stop offset="${i / (SCALE.length - 1)}" stop-color="${color}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${total}" width="${width}" height="${total}" role="img" aria-label="Map of the estimated ping to the nearest VALORANT server in Europe and North America, with the measured cities in white">
<defs><linearGradient id="ping">${stops}</linearGradient><clipPath id="frame"><rect width="${width}" height="${total}" rx="20"/></clipPath></defs>
<g clip-path="url(#frame)">
<rect width="${width}" height="${total}" fill="#09090b"/>
<g fill="none" stroke-linecap="round">
${dots}
</g>
<g fill="#fff">${white}</g>
<rect y="${height}" width="${width}" height="${band}" fill="#111114"/>
<g font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="34" fill="#d4d4d8">
<circle cx="42" cy="${middle}" r="8" fill="#fff"/>${text(66, 'Measured city')}
${text(width - 512, `${SCALE[0][0]} ms`, 'end')}<rect x="${width - 490}" y="${middle - 7}" width="300" height="14" rx="7" fill="url(#ping)"/>${text(width - 40, `${SCALE.at(-1)[0]}+ ms`, 'end')}
</g>
</g>
</svg>
`;
}

export function mapGeoJson(servers, observations) {
  return {
    type: 'FeatureCollection',
    features: observations.map(observation => ({
      type: 'Feature',
      properties: {
        City: observation.city,
        ...Object.fromEntries(serversIn(servers, observation.region)
          .map(server => [server.name, observation.pings[server.id]]).sort((a, b) => a[1] - b[1]).map(([name, ms]) => [name, `${ms} ms`])),
      },
      geometry: { type: 'Point', coordinates: observation.coords },
    })),
  };
}
