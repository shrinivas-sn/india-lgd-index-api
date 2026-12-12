import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'backend', 'data');
const outPath = path.join(frontendDir, 'src', 'generated', 'lgd-code-list.json');

const [statesRaw, districtsRaw, meta] = await Promise.all([
  fs.readFile(path.join(dataDir, 'states.json'), 'utf8'),
  fs.readFile(path.join(dataDir, 'districts.json'), 'utf8'),
  fs.readFile(path.join(dataDir, 'meta.json'), 'utf8'),
]);

const states = JSON.parse(statesRaw)
  .map((s) => ({ code: String(s.code), name: s.name }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const stateNameByCode = new Map(states.map((s) => [s.code, s.name]));

const districts = JSON.parse(districtsRaw)
  .map((d) => ({
    code: String(d.code),
    name: d.name,
    state_code: String(d.state_code),
    state_name: stateNameByCode.get(String(d.state_code)) || '',
  }))
  .sort((a, b) => a.state_name.localeCompare(b.state_name, 'en') || a.name.localeCompare(b.name, 'en'));

const parsedMeta = JSON.parse(meta);
const payload = {
  meta: {
    source: parsedMeta.source,
    source_date: parsedMeta.source_date,
    row_counts: parsedMeta.row_counts,
  },
  states,
  districts,
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`[build-tool-data] Wrote ${states.length} states and ${districts.length} districts.`);
