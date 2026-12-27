const headers = { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store' };
const json = (payload, status = 200) => new Response(JSON.stringify(payload), {status, headers});
const encoder = new TextEncoder();
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
const digest = async token => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token))));
const unavailable = () => json({message:'Email signup is unavailable.'}, 503);

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const buffer = new Uint8Array(4096);
  let length = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (length + value.length > buffer.length) {
      await reader.cancel();
      return undefined;
    }
    buffer.set(value, length);
    length += value.length;
  }
  return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(buffer.subarray(0, length)));
}

async function confirm(db, token, now) {
  const invalid = () => json({message:'This confirmation has expired or was already used.'}, 400);
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return invalid();
  const hash = await digest(token);
  // The preference change and token consumption must commit together.
  const [result] = await db.batch([
    db.prepare(`INSERT INTO email_signups (email, site_updates, product_news)
      SELECT email, 1, product_news FROM email_confirmations
      WHERE token_hash = ? AND issued_at > ?
      ON CONFLICT(email) DO UPDATE SET site_updates=1,
        product_news=excluded.product_news, updated_at=CURRENT_TIMESTAMP`).bind(hash, now - 900),
    db.prepare('DELETE FROM email_confirmations WHERE token_hash = ?').bind(hash)
  ]);
  return result.meta.changes === 1 ? json({ok:true}) : invalid();
}

async function subscribe(env, body, now) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (body?.website) return json({ok:true}, 202);
  if (body?.updates !== true || email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email))
    return json({message:'Check your email address and consent.'}, 400);
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await digest(token);
  const news = body.promotions === true;
  const [, inserted] = await env.DB.batch([
    env.DB.prepare('DELETE FROM email_confirmations WHERE issued_at <= ?').bind(now - 900),
    env.DB.prepare(`INSERT INTO email_confirmations (email, token_hash, product_news, issued_at)
      VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`).bind(email, hash, Number(news), now)
  ]);
  if (inserted.meta.changes) {
    try {
      await env.EMAIL.send({
        from:env.SIGNUP_FROM, to:email, subject:'Confirm your Vocvia subscription',
        text:`Confirm site updates${news ? ' and product news' : ' only'} within 15 minutes. If you did not request this, ignore this email.\n\n${env.SIGNUP_ORIGIN}/confirm.html#${token}`
      });
    } catch {
      await env.DB.prepare('DELETE FROM email_confirmations WHERE token_hash = ?').bind(hash).run();
      return unavailable();
    }
  }
  return json({ok:true, message:'Check your inbox for a confirmation link.'}, 202);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = url.pathname;
    if (!['/api/subscribe','/api/subscribe/status','/api/subscribe/confirm'].includes(route))
      return env.ASSETS.fetch(request);
    const ready = Boolean(env.DB?.batch && env.EMAIL?.send && env.SIGNUP_FROM &&
      url.protocol === 'https:' && env.SIGNUP_ORIGIN === url.origin && env.SIGNUP_LIMIT?.limit);
    const status = route.endsWith('/status');
    if (request.method !== (status ? 'GET' : 'POST')) return json({message:'Method not allowed.'}, 405);
    if (status) return json({ready});
    if (!ready) return unavailable();
    if (request.headers.get('origin') !== url.origin) return json({message:'Request not allowed.'}, 403);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return json({message:'Expected JSON.'}, 415);
    let body;
    try { body = await readBody(request); }
    catch { return json({message:'Invalid request.'}, 400); }
    if (body === undefined) return json({message:'Request too large.'}, 413);
    const now = Math.floor(Date.now() / 1000);
    try {
      if (route.endsWith('/confirm')) return await confirm(env.DB, body?.token, now);
      const limit = await env.SIGNUP_LIMIT.limit({key:request.headers.get('cf-connecting-ip') || 'unknown'});
      if (!limit.success) return json({message:'Please try again later.'}, 429);
      return await subscribe(env, body, now);
    } catch { return unavailable(); }
  }
};
