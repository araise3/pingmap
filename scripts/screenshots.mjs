// Takes the README's screenshots of vlravg's ping map, one per region, showing
// the readings in this repository: the live page is opened in Chrome and its
// data file is swapped for the current one, so a reading shows up before the
// site has rebuilt. No dependencies; needs Chrome and Node 22 or newer.
//
//   node scripts/screenshots.mjs [output folder]
//
// CHROME_PATH names the browser when it is not in a usual place.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readData } from './data.mjs';
import { REGION_NAMES, buildDataset } from './lib.mjs';

const PAGE = 'https://vlravg1.pages.dev/servers';
// Regions nobody has sent a reading from get no picture.
const REGIONS = Object.fromEntries(Object.entries(REGION_NAMES).map(([region, name]) => [region, name.toLowerCase().replaceAll(' ', '-')]));
const VIEWPORT = { width: 1100, height: 1000, deviceScaleFactor: 2, mobile: false };
const sleep = ms => new Promise(done => setTimeout(done, ms));

const chrome = [
  process.env.CHROME_PATH, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(path => path && existsSync(path));
if (!chrome) throw new Error('Chrome was not found; set CHROME_PATH.');

const { servers, observations } = await readData();
const dataset = buildDataset(servers.value, observations.value);
const script = `globalThis.PING_MAP_DATA=${JSON.stringify(dataset)};`;
const folder = resolve(process.argv[2] || fileURLToPath(new URL('../screenshots', import.meta.url)));
const profile = await mkdtemp(join(tmpdir(), 'ping-map-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const closed = new Promise(done => browser.once('exit', done));

async function until(what, check, seconds = 30) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(200)) {
    const value = await check();
    if (value) return value;
  }
  throw new Error(`Timed out waiting for ${what}.`);
}

try {
  const port = await until('Chrome', async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]);
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(entry => entry.type === 'page');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('Could not connect to Chrome.')); });
  const waiting = new Map();
  let lastId = 0, swapped = false;
  const send = (method, params = {}) => new Promise((done, fail) => {
    waiting.set(++lastId, { done, fail });
    socket.send(JSON.stringify({ id: lastId, method, params }));
  });
  const evaluate = async expression => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Fetch.requestPaused') {
      swapped = true;
      send('Fetch.fulfillRequest', {
        requestId: message.params.requestId, responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'text/javascript; charset=utf-8' }],
        body: Buffer.from(script).toString('base64'),
      }).catch(() => {});
    }
    const call = waiting.get(message.id);
    if (!call) return;
    waiting.delete(message.id);
    if (message.error) call.fail(new Error(message.error.message));
    else call.done(message.result);
  };

  await send('Emulation.setDeviceMetricsOverride', VIEWPORT);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }] });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/ping-map/data.js*' }] });
  await send('Page.navigate', { url: PAGE });
  await mkdir(folder, { recursive: true });
  for (const [region, name] of Object.entries(REGIONS)) {
    const expected = observations.value.filter(observation => observation.region === region).length;
    if (!expected) continue;
    await until('the map', () => evaluate(`!!document.querySelector('#map .server-pin')`));
    await evaluate(`document.querySelector('#map-region button[data-region="${region}"]').click()`);
    await until(`the ${region} map with ${expected} readings`, () => evaluate(`
      document.querySelector('#map-region button[data-region="${region}"]').getAttribute('aria-pressed') === 'true'
      && document.getElementById('map-reading-count').textContent === '${expected}'`));
    if (!swapped) throw new Error('The page did not load its data file, so the picture would show old readings.');
    const clip = await evaluate(`(async () => {
      document.activeElement?.blur();
      // Buttons do nothing in a picture, and the corners show the reader's page.
      document.head.insertAdjacentHTML('beforeend', '<style>#map-region,#zoom-in,#zoom-out,#reset-map{visibility:hidden!important}'
        + '#server-ping-map :has(> #zoom-in){visibility:hidden!important}*:not(#server-ping-map,#server-ping-map *){background:transparent!important}</style>');
      await document.fonts.ready;
      await new Promise(done => setTimeout(done, 500));
      const box = document.getElementById('server-ping-map').getBoundingClientRect();
      return { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height, scale: 1 };
    })()`);
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
    await writeFile(join(folder, `${name}.png`), Buffer.from(data, 'base64'));
    console.log(`${name}.png: ${expected} readings, ${Math.round(clip.width)}x${Math.round(clip.height)} at 2x.`);
  }
  await send('Browser.close').catch(() => {});
  socket.close();
} finally {
  await Promise.race([closed, sleep(5000)]);
  browser.kill();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
