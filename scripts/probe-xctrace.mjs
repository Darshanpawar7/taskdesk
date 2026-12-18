// Probe only (perf/typing-lag-probe): the main thread's heaviest frames from `xctrace export` of a Time Profiler table.
import { readFileSync } from 'node:fs';
const xml = readFileSync(process.argv[2], 'utf8');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const attr = (a, k) => { const m = a.match(new RegExp(`\\s${k}="([^"]*)"`)); return m ? unesc(m[1]) : undefined; };
const threadFmt = {}, weightVal = {}, frameName = {}, frameBin = {}, binName = {}, bts = {};
let inRow = false, row = null, bt = null, btId = null, frameId = null, weightId = null, threadId = null;
const tag = /<(\/?)([a-zA-Z-]+)([^>]*?)(\/?)>([^<]*)/g;
const total = { all: 0, main: 0 };
const self = {}, incl = {}, appNear = {}, threads = {};
const add = (o, k, w) => { o[k] = (o[k] || 0) + w; };
let m;
while ((m = tag.exec(xml))) {
  const [, close, name, a, selfClose, text] = m;
  if (!close) {
    const id = attr(a, 'id'), ref = attr(a, 'ref');
    if (name === 'row') { inRow = true; row = { thread: null, weight: 1, frames: null }; continue; }
    if (!inRow) continue;
    if (name === 'thread' && !bt) { const t = ref ?? id; if (id) threadFmt[id] = attr(a, 'fmt'); row.thread = threadFmt[t]; threadId = t; }
    else if (name === 'weight') { const t = ref ?? id; if (id) weightVal[id] = Number(text) || 1; row.weight = weightVal[t] ?? 1; }
    else if (name === 'backtrace') {
      if (ref) row.frames = bts[ref] ?? [];
      else { bt = []; btId = id; if (selfClose) { bts[id] = bt; row.frames = bt; bt = null; } }
    } else if (name === 'frame' && bt) {
      if (ref) bt.push(ref); else { frameName[id] = attr(a, 'name') ?? attr(a, 'addr'); bt.push(id); frameId = id; }
    } else if (name === 'binary' && bt && frameId) {
      if (id) binName[id] = attr(a, 'name'); frameBin[frameId] = binName[ref ?? id];
    }
  } else {
    if (name === 'frame') frameId = null;
    else if (name === 'backtrace' && bt) { bts[btId] = bt; row.frames = bt; bt = null; }
    else if (name === 'row' && row) {
      inRow = false;
      const w = row.weight / 1e6; // ms
      total.all += w;
      add(threads, row.thread ?? '?', w);
      if (!/Main Thread/.test(row.thread ?? '') || !/Taskdesk|Dreamshift/.test(row.thread ?? '')) continue;
      total.main += w;
      const fr = row.frames ?? [];
      if (fr.length) add(self, frameName[fr[0]], w);
      const seen = new Set();
      for (const f of fr) { const n = frameName[f]; if (!seen.has(n)) { seen.add(n); add(incl, n, w); } }
      const app = fr.find((f) => /^Taskdesk/.test(frameBin[f] ?? ''));
      add(appNear, app ? frameName[app] : '(no app frame)', w);
    }
  }
}
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
const pct = (w) => `${w.toFixed(0).padStart(7)} ms ${((100 * w) / (total.main || 1)).toFixed(1).padStart(5)}%`;
console.log(`all samples ${total.all.toFixed(0)} ms, Taskdesk main thread ${total.main.toFixed(0)} ms`);
console.log('\n-- threads'); for (const [k, w] of top(threads, 8)) console.log(`${w.toFixed(0).padStart(7)} ms  ${k}`);
console.log('\n-- main thread, nearest app frame'); for (const [k, w] of top(appNear, 35)) console.log(`${pct(w)}  ${k}`);
console.log('\n-- main thread, inclusive'); for (const [k, w] of top(incl, 70)) console.log(`${pct(w)}  ${k}`);
console.log('\n-- main thread, self'); for (const [k, w] of top(self, 30)) console.log(`${pct(w)}  ${k}`);
