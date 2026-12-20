import fs from 'node:fs';
import { benenne } from './namen.mjs';
const only = process.argv.slice(2);
for (const f of fs.readdirSync('_work').filter((f) => f.startsWith('order-'))) {
  const id = f.slice(6, -5);
  if (only.length && !only.includes(id)) continue;
  const bases = JSON.parse(fs.readFileSync('_work/' + f));
  const seen = new Map();
  const lines = [];
  for (const b of bases) { const r = benenne(id, b); seen.set(r.n, (seen.get(r.n) || []).concat(b)); lines.push(`${b} => ${r.n}${r.unknown ? '   ??' + r.unknown : ''}`); }
  console.log('## ' + id); console.log(lines.join('\n'));
  for (const [n, l] of seen) if (l.length > 1) console.log('DUP', n, l.join(','));
}
