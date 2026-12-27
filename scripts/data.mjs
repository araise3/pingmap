import { readFile } from 'node:fs/promises';

export const dataFile = name => new URL(`../${name}`, import.meta.url);

export async function readData() {
  const read = async name => {
    const text = await readFile(dataFile(name), 'utf8');
    try {
      return { text, value: JSON.parse(text) };
    } catch (error) {
      throw new Error(`${name} is not valid JSON: ${error.message}`);
    }
  };
  const [servers, observations, countries, states] = await Promise.all(['servers.json', 'observations.json', 'countries.json', 'states.json'].map(read));
  return { servers, observations, countries, states };
}
