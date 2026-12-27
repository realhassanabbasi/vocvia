// Run after building the original eight chunks. Keep their order for old bookmarks.
const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');
const dir = path.join(__dirname, '../public/assets');
const terms = [];
const counts = {};
const daily = [];
const keys = new Set();
for (let i = 1; i <= 8; i++) {
  const source = fs.readFileSync(path.join(dir, 'vocvia-terms' + (i === 1 ? '' : '-' + i) + '.js'), 'utf8');
  const start = source.indexOf('.concat(');
  if (start < 0) throw Error('Unexpected catalogue format');
  for (const t of JSON.parse(source.slice(start + 8, source.lastIndexOf(')')))) {
    const key = t.field + '::' + t.name;
    if (!t.name || !t.field || !t.definition || keys.has(key)) throw Error('Invalid entry ' + key);
    keys.add(key);
    counts[t.field] = (counts[t.field] || 0) + 1;
    terms.push(t);
  }
}
for (const field of Object.keys(counts)) {
  const pool = terms.filter(t => t.field === field && !t.kind && t.name.length <= 25 && t.example && t.definition.length < 210);
  for (let i = 0; i < Math.min(5, pool.length); i++) {
    const {name, definition, example} = pool[Math.floor(i * pool.length / 5)];
    daily.push({field, name, definition, example});
  }
}
const chunks = [];
let size = 0;
for (let i = 0; i < terms.length; i += 1600) {
  const rows = terms.slice(i, i + 1600);
  const data = gzipSync(JSON.stringify(rows), {level:9});
  const hash = require('node:crypto').createHash('sha256').update(data).digest('hex');
  fs.writeFileSync(path.join(dir, 'catalogue-' + chunks.length + '.bin'), data);
  chunks.push({hash, count:rows.length});
  size += data.length;
}
fs.writeFileSync(path.join(dir,'shelf.json'), JSON.stringify({chunks, counts, daily}));
console.log(terms.length, 'terms,', daily.length, 'daily words,', size, 'bytes packed');
