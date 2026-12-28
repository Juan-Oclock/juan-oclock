import { randomBytes } from 'node:crypto';

const id = () => randomBytes(18).toString('base64url');
const valid = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{24}$/.test(value);
const outcomes = new Set(['ready','busy','catch','perfect','return','miss','coffee','shades']);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const json = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

// Leases and mailboxes are separate so a heartbeat can never overwrite a throw.
// Each side has a private authorization token and a public, per-connection ID.
// The QR only contains the random invitation. Neither token is in a request URL.
export function createRelay(cache) {
  const put = (key, data, ttl = 32) => cache.set(key, data, { ttl, name: '' });
  const get = key => cache.get(key);
  const limits = new Map();
  return async function relay(request) {
    const url = new URL(request.url);
    url.host = request.headers.get('host') || url.host;
    if (request.headers.get('origin') !== url.origin) return json({}, 403);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return json({}, 415);
    const length = Number(request.headers.get('content-length'));
    if (length > 1536) return json({}, 413);
    const now = Date.now();
    const ip = request.headers.get('x-vercel-forwarded-for') || 'local';
    const limit = limits.get(ip) ?? { count: 0, starts: 0, until: now+60000 };
    if (limit.until <= now) Object.assign(limit, {count:0,starts:0,until:now+60000});
    if (limits.size > 4000) for (const [k,v] of limits) if (v.until <= now) limits.delete(k);
    limits.set(ip, limit);
    if (++limit.count > 900) return json({}, 429);

    let data;
    try {
      const reader = request.body.getReader();
      let raw = '';
      for (;;) {
        const {value,done} = await reader.read();
        if (done) break;
        raw += Buffer.from(value).toString('latin1');
        if (raw.length > 1536) { await reader.cancel(); return json({}, 413); }
      }
      data = JSON.parse(raw);
    } catch { return json({}, 400); }
    if (!data || typeof data !== 'object') return json({}, 400);
    const { op, room, role, token, peer, after } = data;
    if (op === 'create') {
      if (++limit.starts > 30) return json({},429);
      const code = id(), host = {token:id(), session:id(), at:now};
      await put(code+'/host',host);
      if ((await get(code+'/host'))?.token !== host.token) return json({},503);
      return json({room:code,token:host.token});
    }
    if (!valid(room) || !['host','phone'].includes(role)) return json({},400);
    const local = room+'/'+role;
    const remote = room+(role === 'host'?'/phone':'/host');
    const [self,other] = await Promise.all([get(local), get(remote)]);
    if (op === 'join' && role === 'phone') {
      if (!other) return json({},410);
      if (self) return json({},409);
      const player = {token:id(), session:id(), at:now};
      await put(local,player);
      if ((await get(local))?.token !== player.token) return json({},409);
      return json({room,token:player.token,peer:other.session});
    }
    if (!self || self.token !== token || !valid(token)) return json({},410);
    if (op === 'leave') {
      await cache.delete(local);
      return json({});
    }
    if (op === 'send') {
      if (!other || peer !== other.session) return json({},410);
      if (!Array.isArray(data.events) || !data.events.length || data.events.length > 10) return json({},400);
      const events = [];
      for (const event of data.events) {
        if (!Number.isSafeInteger(event?.seq) || event.seq < 1) return json({},400);
        const {type,power,seq} = event;
        if (role === 'host' ? outcomes.has(type) : type === 'cancel') events.push({type,seq});
        else if (role === 'phone' && (type === 'aim' || type === 'throw') &&
                 Number.isFinite(power) && power >= 0 && power <= 1) events.push({type,power,seq});
        else return json({},400);
      }
      const key = other.session+'/'+self.session;
      await put(key,events,10);
      return json({});
    }
    if (op !== 'listen' || !Number.isSafeInteger(after) || after < 0 ||
        (peer !== null && !valid(peer))) return json({},400);
    if (now - self.at > 6000) await put(local,{...self,at:now});
    // Hold each request briefly, coalescing updates. A lost HTTP response
    // simply causes a replay from the last sequence the receiver processed.
    let current = other, checked = now;
    while (!request.signal.aborted && Date.now()-now < 8000) {
      if ((current?.session ?? null) !== peer) return json({peer:current?.session ?? null,events:[]});
      if (peer) {
        const batch = await get(self.session+'/'+peer);
        if (batch?.some(e=>e.seq > after)) return json({peer, events:batch.filter(e=>e.seq > after)});
      }
      await sleep(peer ? 120 : 650);
      if (!peer || Date.now()-checked > 1100) {
        current = await get(remote);
        checked = Date.now();
      }
    }
    return json({peer,events:[]});
  };
}
