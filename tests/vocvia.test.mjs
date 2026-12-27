import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import worker from '../src/worker.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
test('packed and legacy catalogues have identical entries in identical order', () => {
  const shelf = JSON.parse(read('public/assets/shelf.json'));
  const rows = shelf.chunks.flatMap(({count,hash},i) => {
    const data = read('public/assets/catalogue-' + i + '.bin');
    assert.equal(createHash('sha256').update(data).digest('hex'), hash);
    const batch = JSON.parse(gunzipSync(data));
    assert.equal(batch.length,count);
    return batch;
  });
  const original = Array.from({length:8},(_,i) => {
    const text = String(read('public/assets/vocvia-terms' + (i ? '-' + (i+1) : '') + '.js'));
    return JSON.parse(text.slice(text.indexOf('.concat(') + 8, text.lastIndexOf(')')));
  }).flat();
  assert.deepEqual(rows,original);
  const keys = new Set(rows.map(t => t.field + '::' + t.name));
  assert.equal(keys.size, rows.length);
  assert.equal(rows.filter(t => t.name === 'Wireframe').length,3);
  for (const [field,n] of Object.entries(shelf.counts)) assert.equal(rows.filter(t => t.field === field).length, n);
  for (const t of shelf.daily) {
    assert.ok(keys.has(t.field + '::' + t.name));
    assert.ok(shelf.daily.filter(x => x.field === t.field).length >= 3);
  }
});

const origin = 'https://vocvia.example';
const body = {email:'reader@example.com',updates:true,promotions:true};
function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE email_signups(email TEXT PRIMARY KEY,site_updates INTEGER, product_news INTEGER, updated_at TEXT)');
  db.exec(String(read('migrations/0010_email_confirmation.sql')));
  const mail = [];
  const env = {
    SIGNUP_ORIGIN:origin, SIGNUP_FROM:'sender@example.com',
    EMAIL:{send:async message => mail.push(message)},
    SIGNUP_LIMIT:{limit:async () => ({success:true})},
    DB:{
      prepare:sql => ({bind:(...params) => ({run:() => ({meta:db.prepare(sql).run(...params)})})}),
      batch(stmts) {
        db.exec('BEGIN');
        try { const result = stmts.map(stmt => stmt.run()); db.exec('COMMIT'); return result; }
        catch(error) { db.exec('ROLLBACK'); throw error; }
      }
    }
  };
  const post = (data, route = '') => worker.fetch(new Request(origin + '/api/subscribe' + route, {
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)
  }), env);
  const confirm = () => post({token:mail[0].text.split('#')[1]},'/confirm');
  return {db,env,post,mail,confirm};
}
test('mailbox verification is required, single-use and preference-bound',async () => {
  const {db,post,mail,confirm} = fixture();
  assert.equal((await post(body)).status,202);
  await post({...body,promotions:false});
  assert.equal(mail.length,1);
  const query = db.prepare('SELECT * FROM email_signups');
  assert.equal(query.get(),undefined);
  assert.equal((await confirm()).status,200);
  assert.equal(query.get().product_news,1);
  assert.equal((await confirm()).status,400);
  await post({...body,promotions:false});
  assert.equal(query.get().product_news,1);
});
test('expired confirmation never subscribes the address',async () => {
  const {db,post,confirm} = fixture();
  await post(body);
  db.exec('UPDATE email_confirmations SET issued_at=0');
  assert.equal((await confirm()).status,400);
  assert.equal(db.prepare('SELECT * FROM email_signups').get(),undefined);
});
test('handle missing sender, consent, rate limit, size and delivery failure',async () => {
  const {env,post,db} = fixture();
  assert.equal((await post({...body,updates:false})).status,400);
  assert.equal((await post({...body,text:'é'.repeat(2200)})).status,413);
  env.EMAIL.send = async () => {throw Error('Delivery failed');};
  assert.equal((await post(body)).status,503);
  assert.equal(db.prepare('SELECT * FROM email_confirmations').get(),undefined);
  env.SIGNUP_LIMIT.limit = () => ({success:false});
  assert.equal((await post(body)).status,429);
  delete env.EMAIL;
  assert.equal((await post(body)).status,503);
});
