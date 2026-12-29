/* Private past-paper packs (.cdpk). They hold Cambridge questions, so they never live on the website:
   you add them on each device once, and they are kept in this browser's own storage (IndexedDB).
   File: "CDPK1\n" + 10-digit header length + header JSON + image bytes.
   Question: [code, part, qn, marks, type, lvl, sec, diff, text, opts, ans, ms, er, img, pic] */
'use strict';
const Packs = {
  db: null, meta: {}, Q: {}, bySec: {}, urls: {}, ready: null,
  open() {
    if (this.db) return this.db;
    this.db = new Promise((res, rej) => {
      const r = indexedDB.open('cd-packs', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('img'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return this.db;
  },
  async load() {
    try {
      const db = await this.open();
      const all = await new Promise((res) => { const out = {}; const c = db.transaction('meta').objectStore('meta').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; c.onerror = () => res(out); });
      this.meta = {}; this.Q = {}; this.bySec = {};
      for (const [s, m] of Object.entries(all)) {
        const qs = (m.qs || []).map((q) => this.wrap(q));
        this.meta[s] = { code: m.code, built: m.built, of: m.of, parts: (m.parts || []).slice().sort(), n: qs.length, clean: m.clean || 0 };
        this.Q[s] = new Map(qs.map((q) => [q.id, q]));
        const by = {}; for (const q of qs) (by[q.sec] = by[q.sec] || []).push(q);
        this.bySec[s] = by;
      }
    } catch (e) { this.meta = {}; }
    return this.meta;
  },
  wrap(r) {
    const [code, part, qn, marks, type, lvl, sec, diff, text, opts, ans, ms, er, img, pic] = r;
    const live = type === 'MCQ' && Array.isArray(opts) && opts.length === 4 && /^[ABCD]$/.test(ans || '') && !pic;
    return { id: `${code}|${part}`, code, part, qn, marks: Number(marks) || 1, type, lvl, sec, diff, text: text || '', opts, ans, ms: ms || '', er: er || '', imgs: (img || '').split(',').filter(Boolean), pic: !!pic, mcq: type === 'MCQ', live };
  },
  has(s) { return !!(this.meta[s] && this.meta[s].n); },
  complete(s) { const m = this.meta[s]; return !!(m && m.parts.length >= m.of); },
  get(id) { const s = subjOfCode(id.split('|')[0]); return s && this.Q[s] ? this.Q[s].get(id) : null; },
  ofSec(s, sec) { return (this.bySec[s] || {})[sec] || []; },
  all(s) { return this.Q[s] ? [...this.Q[s].values()] : []; },
  papers(s) {
    const by = {};
    for (const q of this.all(s)) (by[q.code] = by[q.code] || []).push(q);
    return Object.entries(by).map(([code, qs]) => ({ code, qs: qs.sort((a, b) => a.qn - b.qn || String(a.part).localeCompare(String(b.part), undefined, { numeric: true })), c: codeParts(code) }))
      .filter((p) => p.c).sort((a, b) => b.c.y - a.c.y || 'wsm'.indexOf(({ ON: 'w', MJ: 's', FM: 'm' })[a.c.ser]) - 'wsm'.indexOf(({ ON: 'w', MJ: 's', FM: 'm' })[b.c.ser]) || a.c.n - b.c.n || a.c.v - b.c.v);
  },
  async add(files, onStep) {
    let done = 0; const msgs = [];
    for (const f of files) {
      try {
        onStep && onStep(f.name);
        const head = new TextDecoder().decode(await f.slice(0, 16).arrayBuffer());
        if (!head.startsWith('CDPK1\n')) { msgs.push(`${f.name} is not a question pack.`); continue; }
        const n = Number(head.slice(6, 16));
        const h = JSON.parse(new TextDecoder().decode(await f.slice(16, 16 + n).arrayBuffer()));
        const base = 16 + n;
        // Copy the pictures into storage as real blobs (some browsers drop file slices later).
        const buf = await f.slice(base).arrayBuffer();
        const db = await this.open();
        await new Promise((res, rej) => {
          const tx = db.transaction(['img', 'meta'], 'readwrite');
          const img = tx.objectStore('img');
          for (const [name, off, len] of h.imgs) img.put(new Blob([buf.slice(off, off + len)], { type: 'image/webp' }), name);
          const meta = tx.objectStore('meta'); const g = meta.get(h.s);
          g.onsuccess = () => {
            const m = g.result && g.result.built === h.built ? g.result : { s: h.s, code: h.code, built: h.built, of: h.of, parts: [], qs: [] };
            if (h.qs) { m.qs = h.qs; m.clean = h.clean || 0; }
            if (!m.parts.includes(h.part)) m.parts.push(h.part);
            meta.put(m, h.s);
          };
          tx.oncomplete = res; tx.onerror = () => rej(tx.error);
        });
        done++;
      } catch (e) { msgs.push(`${f.name} could not be read${e && e.name === 'QuotaExceededError' ? ': this device is out of storage space' : ''}.`); }
    }
    await this.load();
    return { done, msgs };
  },
  async remove(s) {
    const db = await this.open();
    const names = new Set(); for (const q of this.all(s)) for (const n of q.imgs) names.add(n);
    await new Promise((res) => { const tx = db.transaction(['img', 'meta'], 'readwrite'); for (const n of names) tx.objectStore('img').delete(n); tx.objectStore('meta').delete(s); tx.oncomplete = res; tx.onerror = res; });
    await this.load();
  },
  async img(name) {
    if (this.urls[name]) return this.urls[name];
    const db = await this.open();
    const b = await new Promise((res) => { const r = db.transaction('img').objectStore('img').get(name); r.onsuccess = () => res(r.result); r.onerror = () => res(null); });
    if (!b) return '';
    return (this.urls[name] = URL.createObjectURL(b));
  },
};
Packs.ready = typeof indexedDB !== 'undefined' ? Packs.load() : Promise.resolve({});
