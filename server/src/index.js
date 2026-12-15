// Relay pre zive suboje v Slove.
// Jedna izba = jeden Durable Object. Server nevie nic o hre, len prehadzuje
// spravy medzi dvoma hracmi a drzi nastavenie, ktore poslal zakladatel.

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez I, O, 0, 1
const ROOM_TTL = 2 * 60 * 60 * 1000; // dve hodiny necinnosti a izba sa zahodi

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS },
  });
}

function newCode() {
  let c = '';
  const b = new Uint8Array(4);
  crypto.getRandomValues(b);
  for (const n of b) c += ALPHABET[n % ALPHABET.length];
  return c;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    // GET /new -> vrati volny kod izby
    if (url.pathname === '/new') {
      return json({ code: newCode() });
    }

    // GET /r/<KOD> -> websocket do izby
    const m = url.pathname.match(/^\/r\/([A-Za-z0-9]{4,8})$/);
    if (m) {
      const code = m[1].toUpperCase();
      const id = env.ROOM.idFromName(code);
      return env.ROOM.get(id).fetch(request);
    }

    if (url.pathname === '/') return json({ ok: true, service: 'slovo-duel' });
    return json({ error: 'not found' }, 404);
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.cfg = null;       // { lang, mode, len, word }
    this.seats = [];       // [{ ws, seat }]
    this.nextSeat = 0;
    this.loaded = false;
  }

  async load() {
    if (this.loaded) return;
    this.cfg = (await this.state.storage.get('cfg')) || null;
    this.loaded = true;
  }

  async fetch(request) {
    if (request.headers.get('upgrade') !== 'websocket') {
      return json({ error: 'expected websocket' }, 426);
    }
    await this.load();

    // Dvaja hraci na izbu. Treti sa odrazi.
    if (this.seats.length >= 2) {
      const pair = new WebSocketPair();
      pair[1].accept();
      pair[1].send(JSON.stringify({ t: 'full' }));
      pair[1].close(4001, 'full');
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    const pair = new WebSocketPair();
    const ws = pair[1];
    ws.accept();

    const seat = { ws, seat: this.nextSeat++ };
    this.seats.push(seat);
    const host = this.seats.length === 1;

    ws.addEventListener('message', (ev) => this.onMessage(seat, ev));
    ws.addEventListener('close', () => this.onClose(seat));
    ws.addEventListener('error', () => this.onClose(seat));

    ws.send(JSON.stringify({ t: 'hello', host, cfg: this.cfg }));

    if (this.seats.length === 2) {
      this.broadcast({ t: 'peer', ready: !!this.cfg, cfg: this.cfg });
    }

    this.state.storage.setAlarm(Date.now() + ROOM_TTL);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async onMessage(seat, ev) {
    let msg;
    try { msg = JSON.parse(ev.data); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;

    if (msg.t === 'cfg') {
      // Nastavenie posiela len zakladatel a len raz.
      if (this.cfg) return;
      const cfg = {
        lang: String(msg.lang || '').slice(0, 8),
        mode: String(msg.mode || '').slice(0, 16),
        len: Math.max(4, Math.min(8, msg.len | 0)),
        word: String(msg.word || '').slice(0, 8),
        rows: Math.max(4, Math.min(10, msg.rows | 0)) || 6,
      };
      if (!cfg.word) return;
      this.cfg = cfg;
      await this.state.storage.put('cfg', cfg);
      if (this.seats.length > 1) this.broadcast({ t: 'peer', ready: true, cfg: cfg });
      return;
    }

    if (msg.t === 'again') {
      // Odveta meni slovo izby, nech ho dostane aj ten, kto sa znovu pripoji.
      const word = String(msg.word || '');
      if (/^[a-z]{4,8}$/.test(word) && this.cfg) {
        this.cfg = {
          ...this.cfg,
          word,
          len: word.length,
          lang: msg.lang ? String(msg.lang).slice(0, 8) : this.cfg.lang,
          mode: msg.mode ? String(msg.mode).slice(0, 16) : this.cfg.mode,
        };
        await this.state.storage.put('cfg', this.cfg);
      }
      this.toPeer(seat, { ...msg, t: 'oagain' });
      return;
    }

    if (msg.t === 'row' || msg.t === 'end') {
      this.toPeer(seat, { ...msg, t: 'o' + msg.t });
      return;
    }

    if (msg.t === 'ping') {
      try { seat.ws.send(JSON.stringify({ t: 'pong' })); } catch (e) {}
    }
  }

  onClose(seat) {
    const i = this.seats.indexOf(seat);
    if (i < 0) return;
    this.seats.splice(i, 1);
    this.broadcast({ t: 'left' });
  }

  toPeer(from, msg) {
    const s = JSON.stringify(msg);
    for (const o of this.seats) {
      if (o === from) continue;
      try { o.ws.send(s); } catch (e) {}
    }
  }

  broadcast(msg) {
    const s = JSON.stringify(msg);
    for (const o of this.seats) {
      try { o.ws.send(s); } catch (e) {}
    }
  }

  async alarm() {
    await this.state.storage.deleteAll();
    for (const o of this.seats) { try { o.ws.close(4002, 'expired'); } catch (e) {} }
    this.seats = [];
  }
}
