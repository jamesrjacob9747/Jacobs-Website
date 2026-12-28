// Screens and interaction. All data comes through window.Bitla (js/bitla.js).
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const view = $('#view'), home = $('#view-home'), buybar = $('#buybar'), dialog = $('#dialog');

  /* ---------- Formatting ---------- */
  const rupee = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const exact = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${Bitla.pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
  const timeOf = d => clock(d.getHours() + ':' + d.getMinutes());
  const day = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const iso = d => `${d.getFullYear()}-${Bitla.pad(d.getMonth() + 1)}-${Bitla.pad(d.getDate())}`;
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 30); };
  // Names typed into TicketSimply with misspellings are corrected on screen only.
  const FIX = { 'Nagampdam Stadium': 'Nagampadam Stadium', 'Nagampdam Stadium Near Lic': 'Nagampadam Stadium, near LIC', Changanacherry: 'Changanassery', Thalaserry: 'Thalassery',
    Angamali: 'Angamaly', kalamassery: 'Kalamassery', koratty: 'Koratty', Kurupumthara: 'Kurupanthara', Marangatupally: 'Marangattupally', 'Vytila Jn': 'Vyttila Junction', Vytila: 'Vyttila',
    Edapally: 'Edappally', 'Edapally Toll': 'Edappally Toll', Tripunithura: 'Thrippunithura', Thaliparamba: 'Taliparamba', Koyilandi: 'Koyilandy', 'Near KSRTC': 'KSRTC stand', 'Near Ksrtc': 'Near KSRTC',
    'Ksrtc Bus Stand Near National Hospital': 'KSRTC bus stand, near National Hospital', 'Kalamasser Near To Petrol Pump Hp': 'Near the HP petrol pump', Kalamssery: 'Kalamassery',
    'In Front Of Number 3 Private Bus Stand': 'In front of private bus stand no. 3', 'Near Kelachandra Petrol Pump': 'Near Kelachandra petrol pump' };
  const fix = s => FIX[s] || (s || '').replace(/ (Stop|Stand|Road|Building)\b/g, m => m.toLowerCase());

  /* ---------- State, kept for this browser tab ---------- */
  const today = iso(new Date());
  const state = { from: 124, to: 41, /* the full route: Changanassery to Vellarikundu */ date: addDays(today, 1), trip: null, trips: [], berths: [], tax: 0, picked: [], board: null, drop: null, focusType: null, people: {}, contact: {}, ticket: null, women: false, coupon: null, offer: 'direct', cash: null, payWay: CONFIG.payWays[0].id, points: null, show: 'map', sort: 'cheap', f: {}, busSort: 'early', busF: {} };
  try {
    const s = JSON.parse(sessionStorage.getItem('jacobs') || '{}');
    ['from', 'to', 'people', 'contact', 'ticket', 'women', 'coupon', 'points'].forEach(k => { if (s[k]) state[k] = s[k]; });
    if (s.date >= today) state.date = s.date;
    if (!CONFIG.show.coupons) state.coupon = null;
  } catch (e) { /* private mode: start fresh */ }
  const save = () => { try { const { from, to, date, people, contact, ticket, women, coupon, points } = state; sessionStorage.setItem('jacobs', JSON.stringify({ from, to, date, people, contact, ticket, women, coupon, points })); } catch (e) { /* ignore */ } };
  const END = { north: 'Vellarikundu', south: 'Changanassery' };
  const cityOf = (kind, id) => { for (const r of ROUTES) { const s = r[kind].find(x => x.id === id); if (s) return s; } };

  /* ---------- Home: search ---------- */
  function fillFrom() {
    // Each pickup town once, grouped by the way the bus goes from there.
    const seen = new Set();
    $('#from').innerHTML = ROUTES.map(r => `<optgroup label="Towards ${END[r.dir]}">` + r.board.filter(s => !seen.has(s.id) && seen.add(s.id))
      .map(s => `<option value="${s.id}">${esc(s.city)}</option>`).join('') + '</optgroup>').join('');
    $('#from').value = state.from;
  }
  function fillTo() {
    const list = ROUTES.flatMap(r => r.drop.filter(s => Bitla.directionFor(state.from, s.id) === r));
    if (!list.some(s => s.id === state.to)) state.to = (list.find(s => [41, 124].includes(s.id)) || list[list.length - 1]).id;
    $('#to').innerHTML = list.map(s => `<option value="${s.id}">${esc(s.city)}</option>`).join('');
    $('#to').value = state.to;
  }
  function paintSearch() {
    $('#date').value = state.date; $('#date').min = today; $('#date').dispatchEvent(new Event('painted')); // js/glass.js shows it
    if ($('#quick').children.length) $$('#quick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.date === state.date));
    else $('#quick').innerHTML = [0, 1].map(n => { const d = addDays(today, n); return `<button type="button" class="chip" data-date="${d}" aria-pressed="${d === state.date}">${['Today', 'Tomorrow'][n]}</button>`; }).join('');
    $('#women').checked = state.women;
    $('#swap').disabled = !Bitla.directionFor(state.to, state.from);
    const way = Bitla.directionFor(state.from, state.to).dir; if (way !== dir) { dir = way; drawStops(); }
    drawMap(); drawCross(); save();
  }
  function setPair(from, to) { state.from = from; if (to) state.to = to; $('#from').value = from; fillTo(); paintSearch(); }

  /* The route, drawn from the real coordinates of every stop */
  function drawMap() {
    // The chosen trip, or the whole route when the timetable shows the other direction.
    const same = Bitla.directionFor(state.from, state.to).dir === dir, [from, to] = same ? [state.from, state.to] : dir === 'north' ? [124, 41] : [41, 124];
    const r = Bitla.directionFor(from, to), svg = $('#route-map');
    const all = [...r.board, ...r.drop].filter((s, i, l) => s.at && l.findIndex(x => x.id === s.id) === i).sort((a, b) => a.at[0] - b.at[0]);
    const X = s => 146 + (s.at[1] - 75.28) * 172, Y = s => 562 - (s.at[0] - 9.44) * 182;
    const line = l => l.map(s => `${X(s).toFixed(1)},${Y(s).toFixed(1)}`).join(' ');
    const at = s => (s.at ? s : all.reduce((m, x) => (Math.abs(x.at[0] - 9.98) < Math.abs(m.at[0] - 9.98) ? x : m)));
    const a = at(cityOf('board', from)), b = at(cityOf('drop', to));
    const [lo, hi] = [a, b].sort((p, q) => p.at[0] - q.at[0]);
    const mine = all.filter(s => s.at[0] >= lo.at[0] && s.at[0] <= hi.at[0]);
    const label = (s, big, text, sub) => {
      const south = big || s.at[0] < 10.9, x = X(s) + (south ? -16 : 18), y = Y(s);
      return `<text x="${x}" y="${y + (big ? 3 : 5)}" text-anchor="${south ? 'end' : 'start'}" class="${big ? 'end' : 'minor'}">${esc(text)}${sub ? `<tspan x="${x}" dy="19" class="when">${esc(sub)}</tspan>` : ''}</text>`;
    };
    const ends = [[a, cityOf('board', from), 'Board '], [b, cityOf('drop', to), 'Arrive ']];
    const minors = [1, 81, 7, 9, 41, 31].map(id => all.find(s => s.id === id)).filter(s => s && ends.every(([e]) => Math.abs(Y(e) - Y(s)) > 34));
    svg.setAttribute('aria-label', `Map of the route from ${ends[0][1].city} to ${ends[1][1].city}`);
    svg.innerHTML = `<polyline class="road" points="${line(all)}"/><polyline class="mine${drawMap.last === from + '-' + to ? '' : ' draw'}" pathLength="1" points="${line(mine)}"/>` +
      all.map(s => `<circle class="${mine.includes(s) ? 'dot on' : 'dot'}" cx="${X(s).toFixed(1)}" cy="${Y(s).toFixed(1)}" r="2.6"/>`).join('') +
      minors.map(s => label(s, false, s.city)).join('') +
      ends.map(([e, s, w]) => `<circle class="stop" cx="${X(e)}" cy="${Y(e)}" r="9"/>` + label(e, true, s.city, w + clock(s.time))).join('');
    drawMap.last = from + '-' + to;
  }

  /* Cross-section of the coach: the four berth types with their price */
  async function drawCross() {
    const q = query(), trips = await Bitla.search(q).catch(() => []);
    if (!trips[0]) return;
    const l = await Bitla.layout(trips[0]).catch(() => null);
    if (!l) return;
    const price = (deck, kind) => { const b = l.berths.find(x => x.deck === deck && x.kind === kind && x.fare); return b ? rupee(b.fare * (1 + l.taxPercent / 100)) : 'Sold out'; };
    const n = (deck, kind) => l.berths.filter(x => x.deck === deck && x.kind === kind).length;
    const cell = (deck, kind) => `<div class="bed ${kind}"><b>${kind === 'single' ? 'Single' : 'Shared pair'}, ${deck}</b><span class="price">${price(deck, kind)}</span><span class="fine">${n(deck, kind)} berths</span></div>`;
    $('#cross').innerHTML = `<div class="shell">${cell('upper', 'single')}<i></i>${cell('upper', 'pair')}${cell('lower', 'single')}<i>Aisle</i>${cell('lower', 'pair')}</div><div class="wheels"><span></span><span></span></div>`;
    $('#sleep-note').textContent = `Prices shown are ${cityOf('board', q.from).city} to ${cityOf('drop', q.to).city}, with GST included.`;
  }

  /* Timetable: tap a pickup and a drop */
  let dir = 'north';
  function stopLists(d) {
    const r = ROUTES.find(x => x.dir === d);
    const col = (kind, title) => `<div class="${kind}"><h3>${title}</h3><ul>${[...r[kind]].sort((x, y) => Bitla.nightMinutes((x.points[0] || x).time) - Bitla.nightMinutes((y.points[0] || y).time)).map(s => `<li><button type="button" data-kind="${kind}" data-id="${s.id}" data-way="${d}"><span>${esc(s.city).replace('Thalayolap', 'Thalayola\u00ADp')}</span><time>${clock((s.points[0] || s).time)}</time></button></li>`).join('')}</ul></div>`;
    return col('board', 'Picks up in the evening') + col('drop', 'Drops off through the morning');
  }
  function drawStops() {
    $$('#dir button').forEach(b => b.setAttribute('aria-pressed', b.dataset.dir === dir));
    $('#stops').innerHTML = stopLists(dir);
  }
  function drawRefunds() {
    $('#refund-list').innerHTML = refundRows();
  }
  function refundRows() {
    return CONFIG.cancellation.map(c => `<li><span>${c.label}</span><b>${c.keep === 100 ? 'No refund' : `${100 - c.keep}% <small>back</small>`}</b></li>`).join('');
  }
  function query() {
    const a = cityOf('board', state.from), b = cityOf('drop', state.to);
    return { from: state.from, to: state.to, date: state.date, fromBitla: a.bitla, toBitla: b.bitla };
  }

  /* ---------- Choose a berth ---------- */
  const withTax = b => b.fare * (1 + state.tax / 100);
  // A coupon comes off the fare and GST is counted on the rest. TicketSimply's own figure wins once connected.
  function money() {
    const base = state.picked.reduce((s, b) => s + b.fare, 0), c = state.coupon || (CONFIG.directOff && state.offer ? { percent: CONFIG.directOff } : null);
    let off = 0, why = '';
    if (c && base) {
      if (c.min && base < c.min) why = `${c.code} needs a fare of ${rupee(c.min)} or more.`;
      else if (c.berths && state.picked.length < c.berths) why = `${c.code} needs ${c.berths} berths or more.`;
      else off = Math.min(base, c.flat || Math.min(base * c.percent / 100, c.max || Infinity));
    }
    const gst = (base - off) * state.tax / 100;
    const full = base - off + gst, cash = state.cash ? Math.min(full, state.cash.worth) : 0;
    return { base, off, why, gst, cash, full, total: full - cash };
  }
  const total = () => money().total;
  const priceLines = m => `${m.off ? `<li class="saved"><span>${state.coupon ? `Coupon ${esc(state.coupon.code)}` : `Direct booking, ${CONFIG.directOff}% off`}</span><span>-${exact(m.off)}</span></li>` : ''}<li><span>GST ${state.tax}%</span><span>${exact(m.gst)}</span></li>${m.cash ? `<li class="saved"><span>Cash coupon ${esc(state.cash.code)}</span><span>-${exact(m.cash)}</span></li>` : ''}<li class="total"><span>Total</span><span>${exact(m.total)}</span></li>`;
  // The bar follows from the page you'd go back to: book = berths, trip = passengers, passengers = payment.
  const stepBar = now => `<ol class="steps" aria-label="Booking steps">${['Berths', 'Passengers', 'Payment'].map((s, i) => `<li class="${i < now ? 'done' : ''}" ${i === now ? 'aria-current="step"' : ''}><i>${i < now ? icon('check', 16) : i + 1}</i>${s}${i < now ? '<span class="sr">, done</span>' : ''}</li>`).join('')}</ol>`;
  const steps = (title, back) => `${stepBar(['book', 'trip', 'passengers'].indexOf(back[0]))}<div class="crumb"><a class="back" href="#${back[0]}">${icon('back', 20)}<span>${back[1]}</span></a></div><h1 tabindex="-1">${title}</h1>`;
  const nightNote = d => (d.getHours() < 5 ? `<p class="note">${icon('moon')}<span><b>${timeOf(d)} on ${day(d)} is in the middle of the night.</b> Go to the stop late on ${day(new Date(d.getTime() - 864e5))}.</span></p>` : '');

  async function showTrip() {
    const q = query(), a = cityOf('board', q.from), b = cityOf('drop', q.to);
    if (!state.trip || JSON.stringify(state.trip.query) !== JSON.stringify(q)) {
      Object.assign(state, { trip: null, picked: [], board: null, drop: null, focusType: null, berths: [], f: {} });
      view.innerHTML = `<div class="wrap page">${steps(`${esc(a.city)} to ${esc(b.city)}`, ['book', 'Change Trip'])}${strip()}<p class="loading" role="status">Looking for buses on ${day(new Date(q.date + 'T12:00'))}…</p></div>`;
      try { state.trips = await Bitla.search(q); } catch (e) { return fail(e, a, b); }
      if (location.hash !== '#trip' || JSON.stringify(q) !== JSON.stringify(query())) return;
      state.trips = state.trips.filter(t => t.depAt > new Date());
      // One bus a night each way: go straight to its berths. A list appears only if there is a choice.
      if (state.trips.length === 1) return openTrip(state.trips[0]);
      return showList(a, b);
    }
    paintTrip();
  }
  const strip = () => `<div class="strip" role="group" aria-label="Date you board">${Array.from({ length: 7 }, (_, i) => {
    const start = state.date <= addDays(today, 3) ? today : addDays(state.date, -3), d = addDays(start, i), D = new Date(d + 'T12:00');
    return `<button type="button" data-day="${d}" aria-pressed="${d === state.date}"><span>${D.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>${D.getDate()}</b><span>${D.toLocaleDateString('en-IN', { month: 'short' })}</span></button>`;
  }).join('')}</div>`;
  function fail(e, a, b) {
    console.error(e);
    view.innerHTML = `<div class="wrap page">${steps(`${esc(a.city)} to ${esc(b.city)}`, ['book', 'Change Trip'])}<div class="empty"><h2>Buses didn't load</h2><p>Check your connection and try again, or book by phone on ${CONFIG.phone}.</p><button class="btn" data-act="retry">Try Again</button></div></div>`;
  }
  const BUS_SORT = { early: ['Earliest departure', (x, y) => x.depAt - y.depAt], cheap: ['Lowest price', (x, y) => x.fromFare - y.fromFare], quick: ['Shortest trip', (x, y) => (x.arrAt - x.depAt) - (y.arrAt - y.depAt)], room: ['Most berths left', (x, y) => y.left - x.left] };
  const BUS_FILTER = { room: ['Has free berths', t => t.left > 0], eve: ['Leaves before 9 PM', t => t.depAt.getHours() >= 12 && t.depAt.getHours() < 21], dawn: ['Arrives before 6 AM', t => t.arrAt.getHours() < 6] };
  const chip = (attr, key, label, on) => `<button type="button" class="chip" data-${attr}="${key}" aria-pressed="${!!on}">${label}</button>`;
  const sortBox = (id, map, cur) => `<label class="sort">Sort by<select id="${id}">${Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>`;
  function busRows() {
    const list = state.trips.filter(t => Object.keys(state.busF).every(k => !state.busF[k] || BUS_FILTER[k][1](t))).sort(BUS_SORT[state.busSort][1]);
    $('#buses').innerHTML = list.length ? `<ul class="services">${list.map(t => { const m = Math.round((t.arrAt - t.depAt) / 6e4); return `<li><button type="button" class="service" data-trip="${state.trips.indexOf(t)}"><span class="when2"><b>${timeOf(t.depAt)}</b> to <b>${timeOf(t.arrAt)}</b><small>${Math.floor(m / 60)} h ${m % 60} min</small></span><span>${esc(t.coach)}</span><span>${t.left ? plural(t.left, 'berth') + ' left' : 'Sold out'}</span><span class="price">from ${rupee(t.fromFare)}</span></button></li>`; }).join('')}</ul>`
      : '<div class="empty"><h2>No bus fits these filters</h2><p>Turn one off to see more.</p></div>';
    say(plural(list.length, 'bus').replace('buss', 'buses'));
  }
  function showList(a, b) {
    const any = state.trips.length;
    view.innerHTML = `<div class="wrap page">${steps(`${esc(a.city)} to ${esc(b.city)}`, ['book', 'Change Trip'])}${strip()}${any ? `<div class="tools"><div class="chips" role="group" aria-label="Filter buses">${Object.entries(BUS_FILTER).map(([k, v]) => chip('busf', k, v[0], state.busF[k])).join('')}</div>${sortBox('bus-sort', BUS_SORT, state.busSort)}</div><div id="buses"></div>` : `<div class="empty"><h2>No bus left on ${day(new Date(state.date + 'T12:00'))}</h2><p>Pick another date above, or call ${CONFIG.phone} to ask about extra services.</p></div>`}</div>`;
    if (any) busRows();
    ready();
  }
  async function openTrip(t) {
    try { const l = await Bitla.layout(t); state.berths = l.berths; state.tax = l.taxPercent; } catch (e) { return fail(e, cityOf('board', state.from), cityOf('drop', state.to)); }
    state.trip = t;
    state.board = t.boards.length === 1 ? t.boards[0] : null;
    state.drop = t.drops.length === 1 ? t.drops[0] : null;
    paintTrip(); ready();
  }
  /* Filters, shared by the map and the list */
  const mate = b => b.kind === 'pair' && state.berths.find(x => x !== b && x.kind === 'pair' && x.deck === b.deck && x.row === b.row);
  const isWindow = b => b.col === 1 || b.col === 4;
  const lowest = () => Math.min(...state.berths.filter(b => b.free).map(b => b.fare));
  const closed = b => state.women && b.only === 'men';
  const FILTER = { two: ['Two together', b => { const m = mate(b); return !!m && m.free; }], win: ['By the window', isWindow], low: ['Lowest price', b => b.fare === lowest()] };
  const fits = b => b.free && !closed(b) && (!state.focusType || state.focusType === b.deck + b.kind) && Object.keys(FILTER).every(k => !state.f[k] || FILTER[k][1](b));
  const filtering = () => !!state.focusType || Object.keys(FILTER).some(k => state.f[k]);
  const SORT = { cheap: ['Lowest price', (x, y) => x.fare - y.fare], dear: ['Highest price', (x, y) => y.fare - x.fare], front: ['Front of the bus', (x, y) => x.row - y.row], low: ['Lower deck first', (x, y) => (x.deck > y.deck) - (x.deck < y.deck)] };
  function berthRow(b) {
    const tags = [isWindow(b) && 'Window', b.only && (b.only === 'women' ? 'Women only' : 'Men only'), state.women && b.only !== 'women' && b.kind === 'single' && 'No neighbour'].filter(Boolean);
    return `<li><button type="button" class="brow" data-no="${b.no}" aria-pressed="${state.picked.includes(b)}"><b class="tag">${b.no}</b><span><b>${b.kind === 'single' ? 'Single' : 'Pair'}, ${b.deck} deck</b><small>${tags.join(', ') || 'Beside the aisle'}</small></span><span class="price">${rupee(withTax(b))}</span></button></li>`;
  }
  function paintBerths() {
    const list = state.berths.filter(fits).sort(SORT[state.sort][1]), on = filtering();
    $('#berths').innerHTML = state.show === 'map' ? `<div class="decks">${deck('lower')}${deck('upper')}</div>` : list.length ? `<ul class="blist">${list.map(berthRow).join('')}</ul>` : '';
    $('#fitcount').innerHTML = !state.berths.some(b => b.free) ? '<b>This bus is full.</b> Try another date above.' : on || !list.length ? `<b>${list.length ? plural(list.length, 'berth') + (list.length === 1 ? ' fits' : ' fit') : 'No free berth fits'}</b> <button type="button" class="linkbtn" data-act="clear">Clear Filters</button>` : `${plural(list.length, 'berth')} to choose from`;
    $('#sortwrap').hidden = state.show !== 'list';
    $$('[data-show-as]').forEach(x => x.setAttribute('aria-pressed', x.dataset.showAs === state.show));
    $$('.type').forEach(x => x.setAttribute('aria-pressed', x.dataset.type === state.focusType));
    $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'women' ? state.women : !!state.f[x.dataset.f]));
  }
  function berthButton(b) {
    const picked = state.picked.includes(b), where = `${b.kind === 'single' ? 'single' : 'shared pair'}, ${b.deck} deck`;
    const name = b.free ? `Berth ${b.no}, ${where}, ${rupee(withTax(b))}${b.only ? `, ${b.only} only` : ''}${closed(b) ? ', closed while Booking for Women is on' : ''}`
      : `Berth ${b.no}, ${where}, ${b.takenBy ? 'booked by a ' + b.takenBy : 'not on sale'}`;
    const cls = ['berth', b.free ? '' : 'taken', b.only ? 'only' : '', b.kind, closed(b) || (filtering() && !fits(b) && !picked) ? 'dim' : '', state.women && b.only === 'women' ? 'beside' : ''].join(' ');
    const pos = b.col === 'rear' ? 'grid-column:1/-1;justify-self:center' : `grid-column:${b.col}`;
    return `<button type="button" class="${cls}" style="grid-row:${b.row + 1};${pos}" data-no="${b.no}" aria-pressed="${picked}" aria-label="${name}" ${b.free ? '' : 'disabled'}>
      <i class="pillow"></i>${b.free ? `<b class="amt"><i>₹</i>${rupee(withTax(b)).slice(1)}</b>` : `<span class="who">${b.takenBy === 'woman' ? 'Woman' : b.takenBy === 'man' ? 'Man' : 'Held'}</span>`}<span class="no">${b.no}</span>${b.only ? `<em>${b.only === 'women' ? 'Women' : 'Men'}</em>` : ''}</button>`;
  }
  const deck = name => `<div class="deck"><h3>${name === 'lower' ? 'Lower deck' : 'Upper deck'}</h3><div class="coach"><div class="front">${name === 'lower' ? `<span>Door</span>${icon('wheel', 26)}` : '<span>Front</span>'}</div><div class="grid">${state.berths.filter(b => b.deck === name).map(berthButton).join('')}</div></div></div>`;
  const types = () => [['lower', 'single', 'Single, lower'], ['upper', 'single', 'Single, upper'], ['lower', 'pair', 'Pair, lower'], ['upper', 'pair', 'Pair, upper']].map(([d, k, label]) => {
    const all = state.berths.filter(b => b.deck === d && b.kind === k), free = all.filter(b => b.free);
    return all.length ? `<button type="button" class="type" data-type="${d + k}" aria-pressed="${state.focusType === d + k}" ${free.length ? '' : 'disabled'}><span>${label}</span><b>${free.length ? rupee(withTax(free[0])) : 'Sold out'}</b><small>${free.length} left</small></button>` : '';
  }).join('');
  const mapLink = p => (p.at ? ` <a href="https://www.google.com/maps?q=${p.at.join(',')}">Map</a>` : '');
  // Stop name and landmark, without saying the same words twice.
  const place = p => { const n = fix(p.name), l = fix(p.landmark || ''); return l.startsWith(n) ? `${esc(l)}<br><span class="fine">${mapLink(p)}</span>` : `${esc(n)}<br><span class="fine">${esc(l)}.${mapLink(p)}</span>`; };
  function points(kind, list, when) {
    const label = kind === 'board' ? 'Board at' : 'Get off at', cur = state[kind];
    if (list.length === 1) return `<div class="point"><h3>${label}</h3><p><b>${timeOf(when)}</b> ${day(when)}<br>${place(list[0])}</p></div>`;
    return `<fieldset class="point" id="pt-${kind}"><legend>${label}</legend>${list.map(p => `<label class="radio"><input type="radio" name="${kind}" value="${p.id}" ${cur && cur.id === p.id ? 'checked' : ''}><span><b>${clock(p.time)}</b> ${esc(fix(p.name))}<br><span class="fine">${esc(fix(p.landmark))}</span></span></label>`).join('')}<p class="error" id="err-${kind}" role="alert"></p></fieldset>`;
  }
  function paintTrip() {
    const t = state.trip, a = cityOf('board', state.from), b = cityOf('drop', state.to);
    const free = state.berths.filter(x => x.free).length, len = Math.round((t.arrAt - t.depAt) / 6e4);
    view.innerHTML = `<div class="wrap page">${steps(`${esc(a.city)} to ${esc(b.city)}`, ['book', 'Change Trip'])}${strip()}
      <div class="facts"><p><b>${timeOf(t.depAt)}</b><span>${day(t.depAt)}</span></p><i>${Math.floor(len / 60)} h ${len % 60} min</i><p><b>${timeOf(t.arrAt)}</b><span>${day(t.arrAt)}</span></p><p class="coachname"><b>AC sleeper</b><span>${free} of ${state.berths.length} berths free</span></p></div>
      ${nightNote(t.depAt)}
      <div class="choose"><div class="mapcol"><h2 class="pickh">Choose your berths</h2><div class="types" role="group" aria-label="Show one berth type">${types()}</div>
        <div class="tools"><div class="chips" role="group" aria-label="Filter berths">${chip('f', 'women', 'For women', state.women)}${Object.entries(FILTER).map(([k, v]) => chip('f', k, v[0], state.f[k])).join('')}</div></div>
        <div class="tools under"><p class="fine" id="fitcount" role="status"></p><div id="sortwrap">${sortBox('berth-sort', SORT, state.sort)}</div><div class="segmented" role="group" aria-label="Show berths as"><button type="button" data-show-as="map">Map</button><button type="button" data-show-as="list">List</button></div></div>
        <div id="berths"></div>
        <p class="fine legend">Prices include GST. A woman's neighbour in a pair must be a woman, and a man's neighbour a man, unless you book both berths.</p></div>
        <section class="about" aria-labelledby="coach-h"><h2 id="coach-h">Inside the coach</h2>${coachCards()}</section>
        <aside class="side"><div class="points">${points('board', t.boards, t.depAt)}${points('drop', t.drops, t.arrAt)}</div><div class="sum" id="sum"></div></aside></div></div>`;
    paintBerths(); paintSum();
  }
  function paintSum() {
    const n = state.picked.length, m = money();
    $('#sum').innerHTML = n ? `<h2>${plural(n, 'berth')}</h2><ul class="lines">${state.picked.map(b => `<li><span><b>${b.no}</b> ${b.kind === 'single' ? 'Single' : 'Pair'}, ${b.deck}</span><span>${exact(b.fare)}</span><button type="button" class="x" data-drop="${b.no}" aria-label="Remove berth ${b.no}">${icon('close', 16)}</button></li>`).join('')}${priceLines(m)}</ul>${m.why ? `<p class="fine">${esc(m.why)}</p>` : ''}<button class="btn wide" data-act="travellers">Add Passengers</button>`
      : `<h2>No berth chosen yet</h2><p class="fine">Tap a berth to add it. The full price shows here before you go on.${state.coupon ? ` Your code ${esc(state.coupon.code)} is ready.` : ''}</p>`;
    buybar.hidden = !n;
    buybar.innerHTML = n ? `<p><b>${exact(total())}</b><span>${state.picked.map(b => b.no).join(', ')}, GST included</span></p><button class="btn" data-act="travellers">Add Passengers</button>` : '';
    document.body.classList.toggle('buying', !!n);
  }
  function toggleBerth(no) {
    const b = state.berths.find(x => x.no === no), i = state.picked.indexOf(b);
    if (i < 0 && closed(b)) return say(toast(`${no} is beside a man. Turn off For Women to choose it.`));
    if (i < 0 && state.picked.length >= CONFIG.maxBerths) return say(toast(`You can book up to ${CONFIG.maxBerths} berths at a time.`));
    i < 0 ? state.picked.push(b) : state.picked.splice(i, 1);
    const el = $(`#berths [data-no="${no}"]`); if (el) el.setAttribute('aria-pressed', i < 0);
    paintSum(); say(`${plural(state.picked.length, 'berth')} chosen, ${exact(total())}`);
  }
  let toastTimer;
  function toast(t) { let el = $('.toast'); if (!el) { el = document.createElement('p'); el.className = 'toast'; document.body.append(el); } el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3500); return t; }
  function goTravellers() {
    for (const k of ['board', 'drop']) if (!state[k]) {
      const e = $('#err-' + k); e.textContent = k === 'board' ? 'Choose where you will board.' : 'Choose where you will get off.';
      $('#pt-' + k).scrollIntoView({ block: 'center' }); $(`#pt-${k} input`).focus({ preventScroll: true }); return;
    }
    location.hash = 'passengers';
  }

  /* ---------- Passengers ---------- */
  const boardTime = () => { const d = new Date(state.trip.depAt); const [h, m] = state.board.time.split(':'); d.setHours(h, m); return d; };
  function summary() {
    const t = state.trip, row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, stopAt = p => `<b>${esc(fix(p.name))}</b><small>${esc(fix(p.landmark || ''))}</small>`;
    return `<aside class="side checkout"><div class="sum"><h2>Your trip</h2><dl class="trip-facts">${row('From', esc(cityOf('board', state.from).city))}${row('To', esc(cityOf('drop', state.to).city))}${row('Date', day(boardTime()))}
      ${row(state.picked.length > 1 ? 'Berths' : 'Berth', state.picked.map(b => b.no).join(', '))}${row('Bus', 'AC sleeper, 2+1')}${row('Boarding', `${timeOf(boardTime())} ${stopAt(state.board)}`)}${row('Drop-off', `${clock(state.drop.time)} ${stopAt(state.drop)}`)}</dl>
      <h2>Fare</h2><div id="pay-lines">${payLines()}</div>
      <p class="fine agree">By continuing you agree to our <a href="#terms-and-conditions" target="_blank">Terms &amp; Conditions</a> and <a href="#cancellation-policy" target="_blank">Cancellation Policy</a>.</p><button class="btn wide" id="paybtn" type="submit" form="people">Pay ${exact(total())}</button><p class="fine">You pay on Bitla's secure page.</p>${cutoffs(boardTime())}</div></aside>`;
  }
  function payLines(msg) {
    const m = money(), c = state.coupon;
    const box = !CONFIG.show.coupons ? '' : c ? `<div class="applied">${icon('tagline', 20)}<span><b>${esc(c.code)}</b><small>${m.why ? esc(m.why) : `You save ${exact(m.off)} on the fare`}</small></span><button type="button" class="x" data-act="uncoupon" aria-label="Remove ${esc(c.code)}">${icon('close', 16)}</button></div>`
      : `<form id="coupon" class="couponform" novalidate><label class="field">Coupon code<input id="code" autocomplete="off" autocapitalize="characters" aria-describedby="e-code"></label><button class="btn quiet">Apply</button></form><p class="error" id="e-code" role="alert">${msg || ''}</p>${Bitla.offers().length ? `<div class="chips">${Bitla.offers().map(o => `<button type="button" class="chip" data-coupon="${o.code}">${o.code}<span class="sr">: ${o.title}. ${o.note}</span></button>`).join('')}</div>` : ''}`;
    return `${box}<ul class="lines"><li><span>Ticket fare</span><span>${exact(m.base)}</span></li>${priceLines(m)}</ul>`;
  }
  async function useCoupon(code) {
    let c = null, msg = 'No offer has this code. Check the spelling.';
    if (!code) msg = 'Enter a code first.';
    else try { c = await Bitla.coupon(code); if (c && c.reward && state.points !== 8) { c = null; msg = 'This code opens when all eight points of your Compass Card are lit.'; } } catch (e) { console.error(e); msg = "The code couldn't be checked. You can still book without it."; }
    state.coupon = c || state.coupon; save();
    if ($('#pay-lines')) { $('#pay-lines').innerHTML = payLines(c ? '' : msg); $('#paybtn').textContent = `Pay ${exact(total())}`; if (!c && $('#code')) { $('#code').value = code; $('#code').focus(); } else say(`${c.code} added. Total ${exact(total())}`); }
    else say(toast(c ? `${c.code} is ready. It comes off when you choose your berths.` : msg));
    if (!home.hidden) drawDeals();
  }
  function cutoffs(dep) {
    const rows = CONFIG.cancellation.filter(c => c.from > 0).map(c => ({ until: new Date(dep - c.from * 36e5), keep: c.keep })).filter(r => r.until > new Date());
    if (!rows.length) return "<p class=\"fine\">This bus leaves in under 24 hours, so this ticket can't be refunded.</p>";
    return `<details class="cutoffs"><summary>Cancel now and get ${100 - rows[0].keep}% back</summary><ul class="cut">${rows.map(r => `<li>Until ${day(r.until)}, ${timeOf(r.until)}: <b>${100 - r.keep}% back</b></li>`).join('')}<li>After that: <b>no refund</b></li></ul></details>`;
  }
  // One mobile number with its country code. `id` is phone or alt.
  function phoneField(id, label, opt) {
    const c = state.contact, dial = c[id === 'phone' ? 'dial' : 'altDial'] || CONFIG.dialCodes[0][0];
    return `<div><div class="field"><label for="${id}">${label}${opt ? ' <span class="opt">(optional)</span>' : ''}</label><div class="phonebox"><select id="${id}-dial" aria-label="Country code">${CONFIG.dialCodes.map(([n, l]) => `<option value="${n}" ${n === dial ? 'selected' : ''}>+${n} ${l}</option>`).join('')}</select><span class="dial" aria-hidden="true">+${esc(dial)}</span>
      <input id="${id}" type="tel" inputmode="numeric" autocomplete="${opt ? 'off' : 'tel-national'}" maxlength="${dial === '91' ? 10 : 14}" value="${esc(c[id])}" aria-describedby="e-${id}"></div></div><p class="error" id="e-${id}"></p></div>`;
  }
  function showPassengers() {
    if (!state.picked.length || !state.board || !state.drop) return void (location.hash = state.trip ? 'trip' : 'book');
    const c = state.contact, gst = c.gst || {}, opt = ' <span class="opt">(optional)</span>';
    const rider = b => {
      const p = state.people[b.no] || {}, lock = b.only && b.only === 'women' ? 'F' : b.only === 'men' ? 'M' : null, sex = lock || p.sex || (state.women ? 'F' : '');
      const pick = (v, l) => `<label class="pick"><input type="radio" name="sex-${b.no}" value="${v}" ${sex === v ? 'checked' : ''} ${lock && lock !== v ? 'disabled' : ''}><span>${l}</span></label>`;
      return `<div class="rider" role="group" aria-label="Berth ${b.no}"><p class="berth-tag"><b class="tag">${b.no}</b><span>${b.kind === 'single' ? 'Single' : 'Pair'}, ${b.deck}</span></p>
        <div class="r-name"><label class="field">Full name<input id="name-${b.no}" autocomplete="off" value="${esc(p.name)}" aria-describedby="e-name-${b.no}"></label><p class="error" id="e-name-${b.no}"></p></div>
        <div><label class="field">Age<input id="age-${b.no}" inputmode="numeric" maxlength="3" autocomplete="off" value="${esc(p.age)}" aria-describedby="e-age-${b.no}"></label><p class="error" id="e-age-${b.no}"></p></div>
        <div><div class="field" role="radiogroup" aria-label="Gender" id="sex-${b.no}">Gender<div class="picks">${pick('F', 'Female')}${pick('M', 'Male')}</div></div><p class="error" id="e-sex-${b.no}"></p></div>
        ${lock ? `<p class="fine lock">The berth beside this one is booked by a ${lock === 'F' ? 'woman' : 'man'}, so ${b.no} is for ${b.only} only.</p>` : ''}</div>`;
    };
    const way = w => `<label class="payway"><input type="radio" name="payway" value="${w.id}" ${w.id === state.payWay ? 'checked' : ''}><span>${w.label}</span>${w.logos ? `<i>${w.logos.map(([f, alt, wide]) => `<img src="img/${f}" alt="${alt}" width="${wide}" height="23">`).join('')}</i>` : ''}</label>`;
    view.innerHTML = `<div class="wrap page">${steps('Passenger details', ['trip', 'Change Berths'])}<p class="lead tripline">${esc(cityOf('board', state.from).city)} to ${esc(cityOf('drop', state.to).city)}, ${day(boardTime())}, ${timeOf(boardTime())}</p>
      <div class="choose booking"><form id="people" novalidate>
      <section class="person"><h2>${state.picked.length > 1 ? 'Passengers' : 'Passenger'}</h2>${state.picked.map(rider).join('')}</section>
      <section class="person"><h2>Contact</h2><div class="fields">${phoneField('phone', 'Mobile number')}
        <div><label class="field">Email${opt}<input id="email" type="email" autocomplete="email" value="${esc(c.email)}" aria-describedby="e-email"></label><p class="error" id="e-email"></p></div>
        ${CONFIG.show.whatsapp ? `<label class="switch full"><span><b>Send ticket and updates on WhatsApp</b></span><input type="checkbox" role="switch" id="whatsapp" ${c.whatsapp === false ? '' : 'checked'}></label>` : ''}
        ${phoneField('alt', 'Another number', true)}
        <div><label class="field">State<select id="state" autocomplete="address-level1">${Bitla.STATES.map(([n]) => `<option ${n === (c.state || CONFIG.homeState) ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="error"></p></div>
        <div class="full"><label class="field">Address${opt}<input id="address" autocomplete="street-address" maxlength="200" value="${esc(c.address)}"></label><p class="error"></p></div></div></section>
      ${CONFIG.directOff || CONFIG.show.cashCoupon || CONFIG.show.gst ? `<section class="person"><h2>Offer and GST</h2>
        ${CONFIG.directOff ? `<label class="field offer-pick">Select offer<select id="offer"><option value="direct" ${state.offer ? 'selected' : ''}>${CONFIG.directOff}% off, direct booking</option><option value="" ${state.offer ? '' : 'selected'}>No offer</option></select></label>` : ''}
        ${CONFIG.show.cashCoupon ? `<label class="radio"><input type="checkbox" id="has-cash" ${state.cash ? 'checked' : ''}><span>I have a cash coupon</span></label><div id="cash-box" ${state.cash ? '' : 'hidden'}>${cashBox()}</div>` : ''}
        ${CONFIG.show.gst ? `<label class="radio"><input type="checkbox" id="has-gst" ${c.gst ? 'checked' : ''}><span>I need a GST bill</span></label><div class="fields" id="gst-box" ${c.gst ? '' : 'hidden'}><div><label class="field">GST number<input id="gstin" autocomplete="off" autocapitalize="characters" maxlength="15" value="${esc(gst.number)}" aria-describedby="e-gstin"></label><p class="error" id="e-gstin"></p></div>
          <div><label class="field">Company name<input id="company" autocomplete="organization" value="${esc(gst.company)}" aria-describedby="e-company"></label><p class="error" id="e-company"></p></div></div>` : ''}</section>` : ''}
      <section class="person"><h2 id="pay-h">Pay with</h2><div class="payways" role="radiogroup" aria-labelledby="pay-h">${CONFIG.payWays.map(way).join('')}</div></section></form>${summary()}</div></div>`;
    ready();
  }
  function cashBox(msg = '', typed = '') {
    return state.cash ? `<div class="applied">${icon('check', 20)}<span><b>${esc(state.cash.code)}</b><small>${exact(money().cash)} comes off the total</small></span><button type="button" class="x" data-act="uncash" aria-label="Remove ${esc(state.cash.code)}">${icon('close', 16)}</button></div>`
      : `<div class="couponform"><label class="field">Coupon code<input id="cash" autocomplete="off" autocapitalize="characters" value="${esc(typed)}" aria-describedby="e-cash"></label><button type="button" class="btn quiet" data-act="cash">Apply</button></div><p class="error" id="e-cash" role="alert">${msg}</p>${CONFIG.mode === 'sample' ? `<p class="fine">In this preview, try ${SAMPLE_CASH.code}.</p>` : ''}`;
  }
  const paintPrice = () => { $('#pay-lines').innerHTML = payLines(); $('#paybtn').textContent = `Pay ${exact(total())}`; };
  async function useCash() {
    const code = $('#cash').value.trim(); let msg = code ? 'This code is not valid. Check the spelling.' : 'Enter the code first.';
    if (code) try { state.cash = await Bitla.cashCoupon(code); } catch (e) { console.error(e); msg = "The code couldn't be checked. Try again."; }
    if (!$('#cash-box')) return;
    $('#cash-box').innerHTML = cashBox(state.cash ? '' : msg, code); paintPrice();
    if (state.cash) say(`Coupon added. Total ${exact(total())}`); else $('#cash').focus();
  }
  function readPeople() {
    const v = id => ($('#' + id) || { value: '' }).value.trim(), digits = id => v(id).replace(/\D/g, ''), on = id => !!($('#' + id) || {}).checked;
    state.contact = { dial: v('phone-dial'), phone: digits('phone'), email: v('email'), whatsapp: on('whatsapp'), altDial: v('alt-dial'), alt: digits('alt'), state: v('state'), address: v('address'), gst: on('has-gst') ? { number: v('gstin').toUpperCase(), company: v('company') } : null };
    state.payWay = ($('input[name=payway]:checked') || {}).value || state.payWay;
    state.picked.forEach(b => { state.people[b.no] = { name: v('name-' + b.no), age: v('age-' + b.no), sex: ($(`input[name="sex-${b.no}"]:checked`) || {}).value }; });
    save();
  }
  function checkPeople() {
    readPeople();
    const bad = {}, c = state.contact, okPhone = (dial, n) => (dial === '91' ? /^[6-9]\d{9}$/ : /^\d{6,14}$/).test(n), phoneMsg = dial => (dial === '91' ? 'Enter a 10-digit Indian mobile number.' : 'Check the number and the country code.');
    state.picked.forEach(b => {
      const p = state.people[b.no];
      if (p.name.length < 2) bad['name-' + b.no] = 'Enter the name on the photo ID.';
      if (!/^\d+$/.test(p.age) || +p.age < 1 || +p.age > 110) bad['age-' + b.no] = '1 to 110';
      if (!p.sex) bad['sex-' + b.no] = 'Choose one.';
    });
    if (!okPhone(c.dial, c.phone)) bad.phone = phoneMsg(c.dial);
    if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) bad.email = 'Enter an email such as name@example.com.';
    if (c.alt && !okPhone(c.altDial, c.alt)) bad.alt = phoneMsg(c.altDial);
    if (c.gst && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(c.gst.number)) bad.gstin = 'Enter the 15-character GST number.';
    if (c.gst && c.gst.company.length < 2) bad.company = 'Enter the company name.';
    $$('#people .error').forEach(e => { const id = e.id.slice(2); if (!id || id === 'cash') return; e.textContent = bad[id] || ''; const f = $('#' + id); if (f && f.matches('input')) f.setAttribute('aria-invalid', !!bad[id]); });
    const first = Object.keys(bad)[0];
    if (first) { const f = $('#' + first); (f.matches('input') ? f : $('input:not(:disabled)', f)).focus(); say(plural(Object.keys(bad).length, 'field') + ' to fix'); }
    return !first;
  }

  /* ---------- Payment hand-off and ticket ---------- */
  function showPay(failed) {
    if (!state.picked.length || !state.contact.phone) return void (location.hash = 'book');
    view.innerHTML = `<div class="wrap page narrow">${steps(failed ? "Payment didn't go through" : 'Bitla\'s payment page opens here', ['passengers', 'Passengers'])}
      <p class="lead">${failed ? `No ticket was issued. If money left your account, call payment support on ${CONFIG.paymentPhone} and give them your mobile number, ${esc(state.contact.phone)}.` : `On the live site the customer pays ${exact(total())} by ${CONFIG.payWays.find(w => w.id === state.payWay).label} on PayBitla, then comes back to their ticket.`}</p>
      <div class="row"><button class="btn" data-act="pay">${failed ? 'Try Payment Again' : 'Show a Paid Ticket'}</button>${failed ? '' : '<button class="btn quiet" data-act="payfail">Show a Failed Payment</button>'}</div></div>`;
    ready();
  }
  async function pay() {
    const t = state.trip, dep = boardTime(), m = money(), share = m.full / (m.base + m.base * state.tax / 100);
    const before = state.points ?? SAMPLE_REWARD.points, spent = state.coupon && state.coupon.reward && m.off;
    state.ticket = await Bitla.book({ from: cityOf('board', state.from).city, to: cityOf('drop', state.to).city, depAt: dep.toISOString(), arrAt: t.arrAt.toISOString(), board: state.board, drop: state.drop, contact: state.contact, payWay: state.payWay, offer: CONFIG.directOff ? state.offer : '', cash: state.cash,
      berths: state.picked.map(b => ({ no: b.no, deck: b.deck, kind: b.kind, total: withTax(b) * share, ...state.people[b.no], cancelled: false })) });
    state.points = spent ? 1 : Math.min(8, before + 1);
    Object.assign(state, { picked: [], trip: null, people: {}, coupon: null, offer: 'direct', cash: null }); save(); location.hash = 'ticket';
  }
  function sampleTicket() {
    const r = ROUTES[0], a = r.board.find(s => s.id === 1), b = r.drop.find(s => s.id === 9), d = addDays(today, 4);
    return { number: 'JTSAMPLE1', from: a.city, to: b.city, depAt: new Date(d + 'T18:40').toISOString(), arrAt: new Date(addDays(d, 1) + 'T04:20').toISOString(), board: a.points[0], drop: b.points[0], contact: { phone: '9000000000', email: 'name@example.com' },
      berths: [{ no: 'L13', deck: 'lower', kind: 'pair', total: 1468.95, name: 'Sample Passenger One', age: '34', sex: 'F' }, { no: 'L14', deck: 'lower', kind: 'pair', total: 1468.95, name: 'Sample Passenger Two', age: '36', sex: 'M' }] };
  }
  function showTicket() {
    const k = state.ticket; if (!k) return void (location.hash = 'manage');
    const dep = new Date(k.depAt), arr = new Date(k.arrAt), on = k.berths.filter(b => !b.cancelled);
    view.innerHTML = `<div class="wrap page narrow"><h1 tabindex="-1">${on.length ? (on.length > 1 ? `Your ${on.length} berths are booked` : 'Your berth is booked') : 'This ticket is cancelled'}</h1>
      <article class="ticket"><header><p>${esc(k.from)} to ${esc(k.to)}</p><p class="num">Ticket ${esc(k.number)}</p></header>
      <div class="legs"><div><h3>Board</h3><p class="big">${timeOf(dep)}</p><p>${day(dep)}<br>${place(k.board)}</p></div><div><h3>Get off</h3><p class="big">${timeOf(arr)}</p><p>${day(arr)}<br>${place(k.drop)}</p></div></div>
      ${nightNote(dep)}
      <ul class="riders">${k.berths.map(b => `<li class="${b.cancelled ? 'gone' : ''}"><b class="tag">${b.no}</b><span>${esc(b.name)}<br><span class="fine">${b.sex === 'F' ? 'Female' : 'Male'}, ${esc(b.age)}. ${b.kind === 'single' ? 'Single' : 'Pair'}, ${b.deck}${b.cancelled ? '. Cancelled' : ''}</span></span></li>`).join('')}</ul>
      <p class="carry">Show this screen and a government photo ID when you board. No printout needed.${k.contact.whatsapp ? ` We also send it on WhatsApp to ${k.contact.dial && k.contact.dial !== '91' ? `+${esc(k.contact.dial)} ` : ''}${esc(k.contact.phone)}.` : ''}</p>
      ${on.length ? `<div class="trackbox">${icon('pin', 28)}<p><b>Waiting at the stop?</b><br><span class="fine">See where your bus is on the night you travel.</span></p><a class="btn" href="${CONFIG.trackUrl}">Track the Bus</a></div>` : ''}</article>
      ${CONFIG.show.rewards && on.length && state.points ? `<a class="stamp" href="#rewards">${Art.compass(state.points, 72)}<span><b>${state.points === 8 ? 'Your Compass Card is full' : 'One more point on your Compass Card'}</b><br><span class="fine">${state.points} of 8 nights lit${CONFIG.mode === 'sample' ? '. Sample card' : ''}</span></span></a>` : ''}
      <div class="row">${on.length ? '<button class="btn quiet" data-act="cancel">Cancel Berths</button>' : ''}</div>
      <p class="fine">To move your trip to another date, call ${CONFIG.phone}.</p></div>`;
    ready();
  }
  function openCancel() {
    const k = state.ticket, on = k.berths.filter(b => !b.cancelled);
    dialog.innerHTML = `<form method="dialog" id="cancel-form"><h2>Which berths do you want to cancel?</h2>${on.map(b => `<label class="radio"><input type="checkbox" value="${b.no}" ${on.length === 1 ? 'checked' : ''}><span><b>${b.no}</b> ${esc(b.name)}</span></label>`).join('')}<div id="quote"></div><div class="row"><button class="btn danger" type="button" data-act="confirm-cancel">Cancel Berths</button><button class="btn quiet" value="keep">Keep My Ticket</button></div></form>`;
    quote(); dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
  }
  const chosen = () => $$('#cancel-form input:checked').map(i => state.ticket.berths.find(b => b.no === i.value));
  function quote() {
    const c = chosen(), btn = $('[data-act="confirm-cancel"]'); btn.disabled = !c.length;
    if (!c.length) return void ($('#quote').innerHTML = '<p class="fine">Choose a berth to see your refund.</p>');
    const q = Bitla.cancelQuote(state.ticket, c);
    $('#quote').innerHTML = `<ul class="lines"><li><span>Paid</span><span>${exact(q.paid)}</span></li><li><span>Cancellation charge, ${q.rule.keep}%</span><span>${exact(q.kept)}</span></li><li class="total"><span>You get back</span><span>${exact(q.refund)}</span></li></ul><p class="fine">This can't be undone.</p>`;
  }

  /* ---------- Manage bookings and help ---------- */
  function showManage() {
    view.innerHTML = `<div class="wrap page narrow">${'<h1 tabindex="-1">Find your booking</h1>'}<p class="lead">See your ticket, check the pickup point or cancel. You don't need an account.</p>
      <form id="find" novalidate class="person"><label class="field">Ticket number<input id="tno" autocomplete="off" autocapitalize="characters" aria-describedby="e-tno"></label><p class="error" id="e-tno"></p><label class="field">Mobile or email used to book<input id="tcontact" autocomplete="email" aria-describedby="e-tcontact"></label><p class="error" id="e-tcontact"></p><button class="btn wide">Find My Ticket</button></form>
      ${CONFIG.mode === 'sample' ? '<button class="btn quiet" data-act="sample-ticket">Open a Sample Ticket</button>' : ''}</div>`;
    ready();
  }
  function showHelp() {
    const qa = [['Can I sit next to someone I don\'t know?', 'Single berths have no neighbour. In a pair, a woman is only ever placed beside a woman, and a man beside a man, unless you book both berths together.'],
      ['My bus leaves after midnight. Which date do I pick?', 'Pick the date on the clock at your stop. For 2:00 AM on Tuesday, choose Tuesday and reach the stop on Monday night. We remind you before you pay and on the ticket.'],
      ['Do I need to print my ticket?', 'No. Show the ticket on your phone with a government photo ID.'],
      ['How do I cancel?', 'Open Manage Bookings with your ticket number and phone. You see the refund amount before you confirm.'],
      ['Money left my account but I have no ticket', `Call payment support on ${CONFIG.paymentPhone} or write to ${CONFIG.paymentEmail}.`]];
    view.innerHTML = `<div class="wrap page"><h1 tabindex="-1">How can we help?</h1><div class="choose"><div class="faq">${qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<p><a class="btn quiet" href="#faqs">See All Questions</a></p></div>
      <aside class="side"><div class="sum"><h2>Talk to us</h2><p>Bookings and trips<br><a class="big" href="tel:+91${CONFIG.phone}">90610 00277</a></p><p>Payment problems<br><a class="big" href="tel:+91${CONFIG.paymentPhone}">63669 67218</a></p><p>Email<br><a href="mailto:${CONFIG.email}">${CONFIG.email}</a></p><p><a class="btn quiet" href="${CONFIG.trackUrl}">Track the Bus</a></p></div></aside></div></div>`;
    ready();
  }

  /* ---------- Offers, rewards, the coach ---------- */
  function drawDeals() {
    const list = CONFIG.show.coupons ? Bitla.offers() : [], r = CONFIG.show.rewards && CONFIG.mode === 'sample';
    $('#offers').hidden = !list.length && !r;
    $('#deals').innerHTML = list.map(o => { const on = state.coupon && state.coupon.code === o.code; return `<article class="deal"><div><p class="big">${o.title}</p><p>${o.note}</p></div><div class="stub"><code>${o.code}</code><button type="button" class="btn quiet" data-coupon="${o.code}" ${on ? 'disabled' : ''}>${on ? 'Code Added' : 'Use This Code'}</button></div></article>`; }).join('') +
      (r ? `<a class="deal card" href="#rewards">${Art.compass(state.points ?? SAMPLE_REWARD.points, 104)}<span><b class="big">Compass Card</b><br>Eight nights with us, then money off the next.</span></a>` : '');
    $('#offers-note').textContent = CONFIG.mode === 'sample' ? 'Sample offers. Jacobs Travels sets the real ones.' : '';
  }
  function coachCards() {
    const sample = CONFIG.mode === 'sample';
    return `<div class="shots">${CONFIG.photos.map(p => `<figure>${p.src ? `<img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy">` : Art.views[p.art]()}<figcaption>${esc(p.alt)}${p.src ? '' : ' (drawing)'}</figcaption></figure>`).join('')}</div>
      <ul class="amen">${CONFIG.amenities.filter(a => a.sure || sample).map(a => `<li class="${a.sure ? '' : 'ask-owner'}">${icon(a.icon)}<span>${esc(a.label)}${a.sure ? '' : '<small>To confirm</small>'}</span></li>`).join('')}</ul>`;
  }
  /* Two rows of stops that keep moving, one for each direction. Every card starts a trip. */
  function drawBelts() {
    const card = (r, kind, s, copy) => `<li><button type="button" class="stopcard" data-kind="${kind}" data-id="${s.id}" data-way="${r.dir}" ${copy ? 'tabindex="-1"' : ''}>${icon(kind === 'board' ? 'bus' : 'pin', 24)}<span><b>${esc(s.city)}</b><small>${kind === 'board' ? 'Picks up' : 'Drops off'} ${clock((s.points[0] || s).time)}</small></span></button></li>`;
    $('#belts').innerHTML = ROUTES.map(r => {
      const at = s => Bitla.nightMinutes((s.points[0] || s).time), seen = new Set(r.board.map(s => s.id));
      const list = [...r.board.map(s => ['board', s]), ...r.drop.filter(s => !seen.has(s.id)).map(s => ['drop', s])].sort((x, y) => at(x[1]) - at(y[1]));
      const row = copy => `<ul ${copy ? 'aria-hidden="true"' : `aria-label="Stops towards ${END[r.dir]}"`}>${list.map(([k, s]) => card(r, k, s, copy)).join('')}</ul>`;
      return `<h3 class="wrap">Towards ${END[r.dir]}</h3><div class="belt ${r.dir}" style="--t:${list.length * 3.2}s"><div class="run">${row(false)}${row(true)}</div></div>`;
    }).join('');
  }
  function drawWhy() {
    const top = 100 - Math.min(...CONFIG.cancellation.map(c => c.keep)), towns = new Set(ROUTES.flatMap(r => [...r.board, ...r.drop]).map(s => s.id)).size;
    $('#why-art').innerHTML = Art.front();
    $('#why-list').innerHTML = [['bed', 'Pick the exact berth', 'Single or pair, lower or upper.'], ['rupee', 'Full price first', 'GST is included. Nothing is added later.'], ['woman', 'Booking for Women', 'Shows which berths are beside women.'],
      ['pin', 'Track the bus live', 'See where it is while you wait.'], ['undo', 'Cancel online', `Up to ${top}% back when you cancel early.`], ['bus', `${towns} towns, one bus`, 'Board near home and stay in your berth.']]
      .map(([i, h, p]) => `<li><span class="tile">${icon(i, 26)}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join('');
  }
  // Other ways to book, from CONFIG.book
  function drawWays() {
    const k = CONFIG.book, link = { whatsapp: k.whatsapp && `https://wa.me/91${k.whatsapp}?text=${encodeURIComponent(k.whatsappText)}`, phone: k.phone && `tel:+91${k.phone}`, redbus: k.redbus, makemytrip: k.makemytrip };
    $$('.way').forEach(a => {
      const way = a.dataset.way;
      a.parentElement.hidden = !link[way]; if (!link[way]) return;
      a.href = link[way]; const own = $('.brand[data-icon]', a); if (own) own.innerHTML = icon(own.dataset.icon, 22);
      if (way !== 'phone') { a.target = '_blank'; a.rel = 'noopener'; a.insertAdjacentHTML('beforeend', '<span class="sr">, opens in a new tab</span>'); }
    });
    $('.way .num').textContent = k.phone.replace(/(\d{5})(\d{5})/, '$1 $2');
    $('#others').hidden = !Object.values(link).some(Boolean);
  }
  // Money off for booking here, on WhatsApp or by phone, and not on redBus or MakeMyTrip
  function drawDirect() {
    const n = CONFIG.directOff; $('#direct').hidden = !n; if (!n) return;
    $('#direct').innerHTML = `<b>${n}% off</b> <span>when you book here, on WhatsApp or by phone</span>`;
    $$('.way[data-way=whatsapp], .way[data-way=phone]').forEach(a => a.insertAdjacentHTML('beforeend', `<em>${n}% off</em>`));
  }
  // The festive picture that is running today, across the top of the page
  function drawBanner() {
    const b = CONFIG.banners.find(b => b.from <= today && today <= b.to), box = $('#festival');
    const show = on => { box.hidden = !on; $('.hero').classList.toggle('festive', on); };
    show(!!b); if (!b) return;
    box.innerHTML = `<source media="(max-width: 560px) and (min-height: 701px)" srcset="${esc(b.phone || b.image)}"><img alt="${esc(b.alt)}" fetchpriority="high">`;
    const img = $('img', box); img.onerror = () => show(false); img.src = b.image;
  }
  function drawReviews() {
    const sample = CONFIG.mode === 'sample', real = CONFIG.reviews.length || CONFIG.ratings.length;
    $('#reviews').hidden = !real && !sample; if (!real && !sample) return;
    $('#reviews-note').hidden = !!real; $('#reviews-note').textContent = real ? '' : 'Empty until Jacobs Travels sends real reviews. Customers never see these blank cards.';
    $('#reviews-body').innerHTML = reviewCards();
  }
  function reviewCards() {
    const real = CONFIG.reviews.length || CONFIG.ratings.length;
    const stars = n => `<span class="stars" role="img" aria-label="${n ? n + ' out of 5 stars' : 'Rating to come'}">${Array.from({ length: 5 }, (_, i) => `<svg viewBox="0 0 24 24" width="20" height="20" class="${i < n ? 'on' : ''}" aria-hidden="true"><path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg>`).join('')}</span>`;
    const ratings = CONFIG.ratings.length ? CONFIG.ratings : real ? [] : [{ source: 'Google' }, { source: 'redBus' }];
    const list = CONFIG.reviews.length ? CONFIG.reviews : real ? [] : [1, 2, 3].map(() => ({ text: "A passenger's own words go here.", name: 'Passenger name', trip: 'Their trip', stars: 0 }));
    return `${ratings.length ? '<div class="ratings">' : ''}${ratings.map(r => `<${r.url ? `a href="${esc(r.url)}"` : 'div'} class="rating"><b class="big">${r.score || 'Score'}</b><span>${esc(r.source)}<small>${r.count ? r.count.toLocaleString('en-IN') + ' reviews' : 'to come'}</small></span></${r.url ? 'a' : 'div'}>`).join('')}${ratings.length ? '</div>' : ''}
      <ul class="quotes" tabindex="0" aria-label="Reviews">${list.map(q => `<li class="${real ? '' : 'blank'}"><div><span class="mark" aria-hidden="true">\u201C</span>${real && !q.stars ? '' : stars(q.stars)}</div><blockquote>${esc(q.text)}</blockquote><p><b>${esc(q.name)}</b><br><span class="fine">${esc(q.trip)}</span></p></li>`).join('')}</ul>`;
  }
  async function showRewards() {
    const page = body => { view.innerHTML = `<div class="wrap page narrow"><h1 tabindex="-1">Compass Card</h1><p class="lead">Every night you travel lights one point. Light all eight and the next trip costs less.</p>${body}</div>`; ready(); };
    if (CONFIG.mode !== 'sample') return page(`<div class="empty"><h2>Cards open soon</h2><p>Your trips already count. Call ${CONFIG.phone} to ask about your points.</p></div>`);
    if (state.points == null) state.points = (await Bitla.rewards()).points;
    if (location.hash !== '#rewards') return;
    const n = state.points, full = n === 8, w = rupee(SAMPLE_REWARD.worth), used = state.coupon && state.coupon.reward;
    page(`<div class="bigcard">${Art.compass(n, 240)}<div><p class="big">${n} of 8 nights</p><p>${full ? `Your card is full. Take ${w} off your next trip.` : `${plural(8 - n, 'more night')} until ${w} off a trip.`}</p>
      ${full ? `<button type="button" class="btn" data-act="reward" ${used ? 'disabled' : ''}>${used ? 'Added to Your Next Trip' : `Use ${w}`}</button>` : '<a class="btn" href="#book">Book a Night</a>'}</div></div>
      <ol class="how"><li><b>Book with the same mobile number.</b> The number is your card, so there is nothing to carry.</li><li><b>Travel.</b> The point lights up after the bus arrives. Cancelled trips don't count.</li><li><b>Use it.</b> The money comes off before you pay, and the card starts again.</li></ol>
      <p class="fine">Sample card with sample terms.</p>${full ? '' : '<button type="button" class="btn quiet" data-act="fillcard">Fill the Sample Card</button>'}`);
  }

  /* ---------- Routing: one plain #name per screen ---------- */
  function ready() { const h = $('h1', view); if (h && !first) h.focus({ preventScroll: true }); }
  let first = true;
  const screens = { trip: showTrip, passengers: showPassengers, pay: () => showPay(false), 'payment-failed': () => showPay(true), ticket: showTicket, manage: showManage, rewards: showRewards, help: showHelp };
  const titles = { trip: 'Choose your berths', passengers: 'Passengers', pay: 'Payment', 'payment-failed': 'Payment failed', ticket: 'Your ticket', manage: 'Manage bookings', rewards: 'Compass Card', help: 'Help' };
  const pages = Pages({ $, $$, view, esc, clock, today, state, setPair, stopLists, reviewCards, refundRows, ready, say }); // js/pages.js
  Object.entries(pages).forEach(([n, [title, draw]]) => { titles[n] = title; screens[n] = draw; });
  const baseTitle = document.title;
  function route() {
    const name = location.hash.slice(1), show = name === 'rewards' && !CONFIG.show.rewards ? null : screens[name], flow = ['trip', 'passengers', 'pay', 'payment-failed'].includes(name);
    if (name === 'main') return;
    home.hidden = !!show; view.hidden = !show; buybar.hidden = true;
    document.body.classList.remove('buying'); document.body.classList.toggle('flow', flow); document.body.classList.toggle('home', !show);
    document.title = show ? `${titles[name]} | Jacobs Travels` : baseTitle;
    const tab = pages[name] ? '#' + pages[name][2] : ['manage', 'ticket'].includes(name) ? '#manage' : ['help', 'rewards'].includes(name) ? '#' + name : show ? '' : '#book';
    $$('.nav a, .tabs a').forEach(a => (a.getAttribute('href') === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    window.scrollTo(0, 0);
    if (show) show(); else { paintSearch(); drawDeals(); }
    first = false;
  }

  function setWomen(on) {
    state.women = on; save();
    if (!$('#berths')) return;
    const out = state.picked.filter(closed); state.picked = state.picked.filter(b => !closed(b));
    paintBerths(); paintSum();
    if (out.length) say(toast(`${out.map(b => b.no).join(', ')} removed, because it is beside a man.`));
  }

  /* ---------- Events ---------- */
  const act = {
    travellers: goTravellers, retry: showTrip, pay,
    stops: () => { const on = $('#stops').classList.toggle('open'); $('#more').setAttribute('aria-expanded', on); $('#more').textContent = on ? 'Hide Stops and Times' : 'See All Stops and Times'; },
    pause: () => { const on = $('#belts').classList.toggle('still'); $('#pause').textContent = on ? 'Play' : 'Pause'; $('#pause').setAttribute('aria-label', on ? 'Play the moving stops' : 'Pause the moving stops'); },
    clear: () => { state.focusType = null; state.f = {}; paintBerths(); $('[data-f]').focus(); },
    cash: useCash, uncash: () => { state.cash = null; $('#cash-box').innerHTML = cashBox(); paintPrice(); $('#cash').focus(); },
    uncoupon: () => { state.coupon = null; save(); $('#pay-lines').innerHTML = payLines(); $('#paybtn').textContent = `Pay ${exact(total())}`; $('#code').focus(); },
    reward: async () => { await useCoupon(SAMPLE_REWARD.code); showRewards(); }, fillcard: () => { state.points = 8; save(); showRewards(); }, payfail: () => { location.hash = 'payment-failed'; }, cancel: openCancel,
    'sample-ticket': () => { state.ticket = sampleTicket(); save(); location.hash = 'ticket'; },
    'confirm-cancel': async () => { const c = chosen(), q = await Bitla.cancel(state.ticket, c); c.forEach(b => { b.cancelled = true; }); save(); dialog.close ? dialog.close() : dialog.removeAttribute('open'); showTicket(); say(toast(`${plural(c.length, 'berth')} cancelled. Refund ${exact(q.refund)}.`)); }
  };
  document.addEventListener('click', e => {
    const t = e.target.closest('button, a'); if (!t) return;
    const d = t.dataset;
    if (t.hash && t.hash === location.hash && t.origin === location.origin && screens[t.hash.slice(1)]) { e.preventDefault(); route(); return; } // a link to the page you are on goes back to its top
    if (d.act) act[d.act]();
    else if (d.date) { state.date = d.date; paintSearch(); $(`[data-date="${d.date}"]`).focus(); }
    else if (d.day) { state.date = d.day; save(); showTrip(); }
    else if (d.trip) openTrip(state.trips[+d.trip]);
    else if (d.no) toggleBerth(d.no);
    else if (d.drop) { toggleBerth(d.drop); ($(`#berths [data-no="${d.drop}"]`) || $('#sum h2')).focus({ preventScroll: true }); }
    else if (d.type) { state.focusType = state.focusType === d.type ? null : d.type; paintBerths(); }
    else if (d.f === 'women') setWomen(!state.women);
    else if (d.f) { state.f[d.f] = !state.f[d.f]; paintBerths(); }
    else if (d.showAs) { state.show = d.showAs; paintBerths(); }
    else if (d.busf) { state.busF[d.busf] = !state.busF[d.busf]; t.setAttribute('aria-pressed', state.busF[d.busf]); busRows(); }
    else if (d.coupon) useCoupon(d.coupon);
    else if (d.dir) { dir = d.dir; drawStops(); drawMap(); }
    else if (d.kind) { const id = +d.id; if (d.kind === 'board') { const far = d.way && (d.way === 'north' ? 41 : 124); setPair(id, far && Bitla.directionFor(id, far) ? far : 0); } else { const r = ROUTES.find(x => x.dir === (d.way || dir)); setPair(Bitla.directionFor(state.from, id) ? state.from : r.board.find(s => s.id === (r.dir === 'north' ? 124 : 41)).id, id); } if (home.hidden) return void (location.hash = 'book'); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  });
  $('#from').addEventListener('change', e => setPair(+e.target.value));
  $('#to').addEventListener('change', e => { state.to = +e.target.value; paintSearch(); });
  $('#date').addEventListener('change', e => { if (e.target.value) state.date = e.target.value; paintSearch(); });
  const moved = () => document.body.classList.toggle('moved', scrollY > 16);
  addEventListener('scroll', moved, { passive: true }); moved();
  $('#women').addEventListener('change', e => setWomen(e.target.checked));
  $('#swap').addEventListener('click', () => setPair(state.to, state.from));
  $('#search').addEventListener('submit', e => { e.preventDefault(); if (state.date < today) { $('#search-error').textContent = 'Choose today or a later date.'; return; } $('#search-error').textContent = ''; location.hash = 'trip'; });
  document.addEventListener('submit', async e => {
    if (e.target.id === 'people') { e.preventDefault(); if (checkPeople()) location.hash = 'pay'; }
    if (e.target.id === 'coupon') { e.preventDefault(); useCoupon($('#code').value.trim()); }
    if (e.target.id === 'find') {
      e.preventDefault();
      const no = $('#tno').value.trim(), c = $('#tcontact').value.trim();
      $('#e-tno').textContent = no ? '' : 'Enter the ticket number from your SMS or email.'; $('#e-tcontact').textContent = c ? '' : 'Enter the mobile or email you booked with.';
      if (!no || !c) return void $(no ? '#tcontact' : '#tno').focus();
      try {
        const k = state.ticket, mine = k && k.number === no.toUpperCase() && [k.contact.phone, k.contact.email].includes(c) ? k : await Bitla.findTicket(no, c);
        if (mine) { state.ticket = mine; location.hash = 'ticket'; } else $('#e-tno').textContent = 'No ticket matches these two details. Check both and try again.';
      } catch (err) { console.error(err); $('#e-tno').textContent = `Your ticket didn't load. Try again, or call ${CONFIG.phone}.`; }
    }
  });
  document.addEventListener('input', e => { const t = e.target, err = t.id && $('#e-' + t.id); if (err && t.getAttribute('aria-invalid') === 'true') { t.removeAttribute('aria-invalid'); err.textContent = ''; } if (t.closest('#people')) readPeople(); if (e.target.closest('#cancel-form')) quote(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'cash') { e.preventDefault(); useCash(); } });
  document.addEventListener('change', e => {
    const id = e.target.id;
    if (id === 'offer') { state.offer = e.target.value; if (state.cash) $('#cash-box').innerHTML = cashBox(); paintPrice(); say(`Total ${exact(total())}`); }
    if (id === 'has-gst') { $('#gst-box').hidden = !e.target.checked; if (e.target.checked) $('#gstin').focus(); }
    if (id === 'has-cash') { $('#cash-box').hidden = !e.target.checked; if (e.target.checked) $('#cash').focus(); else { state.cash = null; $('#cash-box').innerHTML = cashBox(); paintPrice(); } }
    if (id === 'phone-dial' || id === 'alt-dial') { $('#' + id.replace('-dial', '')).maxLength = e.target.value === '91' ? 10 : 14; e.target.nextElementSibling.textContent = '+' + e.target.value; }
    if (e.target.closest('#people')) readPeople();
  });
  document.addEventListener('change', e => { if (e.target.id === 'berth-sort') { state.sort = e.target.value; return paintBerths(); } if (e.target.id === 'bus-sort') { state.busSort = e.target.value; return busRows(); } const k = e.target.name; if ((k === 'board' || k === 'drop') && state.trip) { state[k] = state.trip[k + 's'].find(p => p.id === +e.target.value); $('#err-' + k).textContent = ''; } });
  addEventListener('hashchange', route);

  $('#swap').innerHTML = icon('swap'); $('#search .btn').insertAdjacentHTML('afterbegin', icon('search', 24));
  [['#from', 'bus'], ['#to', 'pin'], ['#date', 'calendar']].forEach(([f, i]) => $(f).closest('.field').insertAdjacentHTML('afterbegin', icon(i, 24)));
  $$('.tabs a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.icon, 24)));
  $('#year').textContent = Math.max(2026, new Date().getFullYear());
  $('#sample-note').hidden = CONFIG.mode !== 'sample';
  $$('[data-show]').forEach(el => { el.hidden = !CONFIG.show[el.dataset.show]; });
  $('#scene').innerHTML = Art.scene(); $('#coach-home').innerHTML = coachCards(); drawBelts(); drawWays(); drawBanner(); drawDirect(); drawWhy(); drawReviews();
  // What the chat assistant may use
  window.Jacobs = { state, today, addDays, day, clock, timeOf, rupee, open: ({ from, to, date }) => { setPair(from, to); state.date = date; save(); location.hash === '#trip' ? showTrip() : (location.hash = 'trip'); } };
  fillFrom(); fillTo(); drawStops(); drawRefunds(); route();
})();
