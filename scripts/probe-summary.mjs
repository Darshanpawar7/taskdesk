// Probe only (perf/typing-lag-probe): view body runs per typing window, from the simulator's unified log.
import { readFileSync } from 'node:fs';
const lines = readFileSync(process.argv[2], 'utf8').split('\n');
const wins = {};
let cur = null;
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
for (const l of lines) {
  const m = l.match(/MARK (START|END) (\S+)/);
  if (m) { if (m[1] === 'START') { cur = m[2]; wins[cur] = { body: {}, note: {}, changes: {} }; } else cur = null; continue; }
  if (!cur) continue;
  const w = wins[cur];
  let b = l.match(/BODY (\S+)/);
  if (b) { bump(w.body, b[1]); continue; }
  b = l.match(/NOTE (.*)$/);
  if (b) { bump(w.note, b[1].replace(/[\d.]+$/, 'N')); continue; }
  b = l.match(/(TaskChat|TaskListView)[^:]*: (.*)$/);
  if (b) bump(w.changes, `${b[1]}: ${b[2].slice(0, 160)}`);
}
for (const [v, w] of Object.entries(wins)) {
  console.log(`== ${v}`);
  for (const [k, n] of Object.entries(w.body).sort((a, b) => b[1] - a[1])) console.log(`  body ${k}: ${n}`);
  for (const [k, n] of Object.entries(w.note).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  note ${k}: ${n}`);
  for (const [k, n] of Object.entries(w.changes).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  why ${n}x ${k}`);
}
if (!Object.keys(wins).length) console.log('no typing windows found in the log; first lines:\n' + lines.slice(0, 20).join('\n'));
