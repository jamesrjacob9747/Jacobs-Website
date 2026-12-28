// "Ask Jacobs": answers from the site's own timetable, prices and rules. No outside AI service, nothing is stored.
// It never guesses: anything it can't answer from this data goes to the phone number.
(() => {
  const $ = s => document.querySelector(s), J = window.Jacobs;
  if (!CONFIG.show.chat) return;
  const ALIAS = { kochi: 'Ernakulam', cochin: 'Ernakulam', calicut: 'Kozhikode', trichur: 'Thrissur', cannanore: 'Kannur', alwaye: 'Aluva', tellicherry: 'Thalassery', badagara: 'Vadakara', palai: 'Pala', tripunithura: 'Thrippunithura' };
  const names = {};
  ROUTES.forEach(r => ['board', 'drop'].forEach(k => r[k].forEach(s => [s.city, s.bitla].forEach(n => { names[n.toLowerCase()] = s.city; }))));
  Object.entries(ALIAS).forEach(([a, c]) => { names[a] = c; });
  const rx = new RegExp('\\b(' + Object.keys(names).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g');
  const find = (kind, city) => ROUTES.map(r => [r, r[kind].find(s => s.city === city)]).filter(x => x[1]);

  function dateIn(t) {
    if (/\btoday|tonight\b/.test(t)) return J.today;
    if (/day after tomorrow/.test(t)) return J.addDays(J.today, 2);
    if (/tomorrow/.test(t)) return J.addDays(J.today, 1);
    const w = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].findIndex(d => new RegExp(`\\b${d}(day|sday|nesday|rsday|urday)?\\b`).test(t));
    if (w >= 0) for (let i = 0; i < 7; i++) { const d = J.addDays(J.today, i); if (new Date(d + 'T12:00').getDay() === w) return d; }
    return null;
  }
  async function trip(a, b, t) {
    let pair; for (const r of ROUTES) { const x = r.board.find(s => s.city === a), y = r.drop.find(s => s.city === b); if (x && y && Bitla.directionFor(x.id, y.id)) pair = [x, y]; }
    if (!pair) return { text: `Our bus doesn't take passengers from ${a} to ${b}. Call us to ask about nearby stops.`, call: true };
    const date = dateIn(t) || J.state.date, d = J.day(new Date(date + 'T12:00'));
    let list; try { list = (await Bitla.search({ from: pair[0].id, to: pair[1].id, date, fromBitla: pair[0].bitla, toBitla: pair[1].bitla })).filter(x => x.depAt > new Date()); } catch (e) { return { text: "I couldn't load the buses just now. Try again in a minute, or call us.", call: true }; }
    if (!list.length) return { text: `There is no bus left from ${a} to ${b} on ${d}. Try another date.`, chips: [`${a} to ${b} tomorrow`] };
    const x = list[0];
    return { text: `${a} to ${b}, ${d}: board at ${J.timeOf(x.depAt)} and arrive at ${J.timeOf(x.arrAt)}. ${x.left ? `${x.left} berths are free, from ${J.rupee(x.fromFare)} with GST.` : 'It is sold out.'}${list.length > 1 ? ` ${list.length} buses run that night.` : ''}`, go: { from: pair[0].id, to: pair[1].id, date } };
  }
  function stopTimes(city) {
    const line = (k, w) => find(k, city).map(([r, s]) => `towards ${r.dir === 'north' ? 'Vellarikundu' : 'Changanassery'}, the bus ${w} at ${J.clock((s.points[0] || s).time)}`);
    return { text: `${city}: ${[...line('board', 'picks up'), ...line('drop', 'drops off')].join('; ')}. Tell me both towns and I will find the bus.`, chips: [] };
  }
  async function reply(q) {
    const t = q.toLowerCase(), hits = [...t.matchAll(rx)].map(m => ({ city: names[m[1]], from: /from\s+$/.test(t.slice(0, m.index)) })).filter((h, i, l) => l.findIndex(x => x.city === h.city) === i);
    if (hits.length > 1) { const [a, b] = hits[1].from ? [hits[1], hits[0]] : hits; return trip(a.city, b.city, t); }
    if (/refund|cancel/.test(t)) return { text: CONFIG.cancellation.map(c => `${c.label}: ${c.keep === 100 ? 'no refund' : 100 - c.keep + '% back'}`).join('. ') + '. Time is counted to the departure from your own stop.', link: ['#manage', 'Find My Booking'] };
    if (/track|where.*bus|bus.*where|late|delay/.test(t)) return { text: 'You can see where the bus is on the live tracking page.', link: [CONFIG.trackUrl, 'Track the Bus'] };
    if (/money|debited|payment|paid|failed|upi/.test(t)) return { text: `If money left your account and no ticket came, call payment support on ${CONFIG.paymentPhone}. Keep your mobile number and the time of payment ready.`, link: ['tel:+91' + CONFIG.paymentPhone, 'Call Payment Support'] };
    if (/coupon|offer|discount|promo/.test(t) && CONFIG.directOff && !CONFIG.show.coupons) return { text: `You get ${CONFIG.directOff}% off when you book on this website, on WhatsApp or by phone. Here it comes off the fare by itself, no code needed.` };
    if (/coupon|offer|discount|code|promo/.test(t) && CONFIG.show.coupons) { const o = Bitla.offers(); return { text: o.length ? o.map(c => `${c.code}: ${c.title}. ${c.note}`).join(' ') + (CONFIG.mode === 'sample' ? ' These are sample codes.' : '') : 'There is no offer running today.' }; }
    if (/reward|point|loyal|compass/.test(t) && CONFIG.show.rewards) return { text: 'Each night you travel lights one point on your Compass Card. When all eight are lit you get money off a trip.', link: ['#rewards', 'See My Card'] };
    if (/wom[ae]n|lady|ladies|girl|safe|alone/.test(t)) return { text: 'Turn on Booking for Women when you search. Berths beside men are then closed to you, and berths beside women are marked. A single berth has no neighbour at all.' };
    if (/midnight|which date|2 ?am/.test(t)) return { text: 'Pick the date on the clock at your stop. For 2:00 AM on Tuesday, choose Tuesday and reach the stop on Monday night.' };
    if (/print|id card|photo id|\bid\b|aadhaar/.test(t)) return { text: 'No printout is needed. Show the ticket on your phone with a government photo ID.' };
    if (/ticket|booking|pnr|status/.test(t)) return { text: 'Open Manage Bookings with your ticket number and mobile to see your ticket or cancel it.', link: ['#manage', 'Find My Booking'] };
    if (/price|fare|cost|cheap|how much|rate/.test(t)) return { text: 'The price depends on your two towns and the berth. Tell me both, for example "Kottayam to Kannur tomorrow".', chips: ['Kottayam to Kannur tomorrow'] };
    if (hits.length) return stopTimes(hits[0].city);
    if (/^(hi|hello|hey|namaste|namaskaram)\b/.test(t)) return { text: 'Hello. Tell me where you are going, for example "Aluva to Kozhikode on Friday".' };
    if (/call|human|person|phone|number|talk/.test(t)) return { text: `Bookings and trips: ${CONFIG.phone}.`, call: true };
    return { text: "I don't have an answer for that. Our team will.", call: true };
  }

  const btn = document.createElement('button'), box = document.createElement('section');
  btn.className = 'askbtn'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'ask'); btn.innerHTML = `${icon('chat', 24)}<span>Ask Jacobs</span>`;
  box.id = 'ask'; box.className = 'ask'; box.hidden = true; box.setAttribute('aria-label', 'Ask Jacobs');
  box.innerHTML = `<header><div><h2>Ask Jacobs</h2><p class="fine">Automatic answers about buses, fares and refunds</p></div><button type="button" class="x" aria-label="Close">${icon('close')}</button></header><div class="log" role="log" aria-live="polite"></div><form><label class="sr" for="askq">Your question</label><input id="askq" autocomplete="off" placeholder="Aluva to Kozhikode on Friday"><button class="btn">Ask</button></form>`;
  document.body.append(btn, box);
  const log = box.querySelector('.log'), input = box.querySelector('input');
  const chips = l => { if (!l.length) return; const d = document.createElement('div'); d.className = 'asks'; l.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = c; b.onclick = () => ask(c); d.append(b); }); log.append(d); };
  const bubble = (who, text) => { const p = document.createElement('p'); p.className = 'msg ' + who; p.textContent = text; log.append(p); log.scrollTop = log.scrollHeight; return p; };
  const START = ['Changanassery to Vellarikundu tomorrow', 'How do refunds work?', 'Where is my bus?', ...(CONFIG.show.coupons || CONFIG.directOff ? ['Any offers?'] : [])];
  async function ask(q) {
    log.querySelectorAll('.asks').forEach(x => x.remove());
    bubble('me', q); const r = await reply(q), p = bubble('it', r.text);
    if (r.go) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'See Berths'; b.onclick = () => { open(false); J.open(r.go); }; p.append(b); }
    const l = r.call ? ['tel:+91' + CONFIG.phone, 'Call ' + CONFIG.phone] : r.link;
    if (l) { const a = document.createElement('a'); a.className = 'btn quiet'; a.href = l[0]; a.textContent = l[1]; if (l[0][0] === '#') a.onclick = () => open(false); p.append(a); }
    chips(r.chips || []); log.scrollTop = log.scrollHeight;
  }
  function open(on) { box.hidden = !on; btn.hidden = on; btn.setAttribute('aria-expanded', on); if (on) { if (!log.children.length) { bubble('it', 'Where are you going? Type two towns and a day, or pick a question.'); chips(START); } input.focus(); } else btn.focus({ preventScroll: true }); }
  btn.onclick = () => open(true); box.querySelector('.x').onclick = () => open(false);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  box.querySelector('form').onsubmit = e => { e.preventDefault(); const q = input.value.trim(); if (q) { input.value = ''; ask(q); } };
})();
