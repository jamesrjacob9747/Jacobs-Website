// The only file that talks to TicketSimply. Screens call these functions and get plain objects back,
// so connecting or changing the backend never means editing a screen.
//
//   Bitla.search({from, to, date})  -> [trip]
//   Bitla.layout(trip)              -> {berths, taxPercent}
//   Bitla.book(order)               -> ticket
//   Bitla.findTicket(number, contact) -> ticket
//   Bitla.offers() / Bitla.coupon(code) -> {code, title, note, flat | percent, max, min, berths}
//   Bitla.cashCoupon(code)         -> {code, worth} or null, for a code given when a trip was moved or cancelled
//   Bitla.STATES                    -> [[name, id]]
//   Bitla.rewards(phone)            -> {points, worth, code}
//   Bitla.send(kind, data)          -> nothing; kind is 'contact', 'feedback' or 'agent'
//   Bitla.phoneBooking({ticket, phone}) -> {url} of the page that confirms it
//   Bitla.cancelQuote(ticket, berths) / Bitla.cancel(ticket, berths)
//
// Sample mode feeds recorded responses through the SAME parsing code as live mode.
window.Bitla = (() => {
  const live = () => CONFIG.mode === 'live';
  const pad = n => String(n).padStart(2, '0');
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

  async function post(body) {
    const res = await fetch(CONFIG.apiBase + '/api/cms_booking_engine.json', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('TicketSimply answered ' + res.status);
    return res.json();
  }

  /* ---------- Route helpers ---------- */
  const stop = (dir, kind, id) => ROUTES.find(r => r.dir === dir)[kind].find(s => s.id === id);
  const directionFor = (from, to) => ROUTES.find(r => r.board.some(s => s.id === from) && r.drop.some(s => s.id === to) &&
    nightMinutes(r.board.find(s => s.id === from).time) < nightMinutes(r.drop.find(s => s.id === to).time));
  // The bus leaves in the evening and arrives next morning, so 02:00 sorts after 23:55.
  function nightMinutes(t) { const v = mins(t); return v < 720 ? v + 1440 : v; }

  /* ---------- Parsing: TicketSimply shapes -> plain objects ---------- */
  const coords = url => { const m = /loc:([\d.]+),([\d.]+)/.exec(url || ''); return m ? [+m[1], +m[2]] : null; };
  const stage = s => ({ name: s[1], time: s[3], landmark: s[6], at: coords(s[7]), id: s[8] });
  function parseTrip(r, q) {
    const uniq = list => list.filter((s, i) => list.findIndex(x => x.name === s.name && x.time === s.time) === i);
    const boards = uniq(r.boarding_stages.map(stage)), drops = uniq(r.dropoff_stages.map(stage));
    // The pickup point's own time wins over the city time: on the live system they can differ.
    const dep = boards[0] ? boards[0].time : r.dept_date_num;
    const arr = drops[0] ? drops[0].time : r.arr_date_num;
    const depAt = new Date(q.date + 'T' + dep + ':00');
    const arrAt = new Date(q.date + 'T' + arr + ':00');
    if (arrAt <= depAt) arrAt.setDate(arrAt.getDate() + 1);
    return { id: r.res_id, query: q, coach: r.coach_name, boards, drops, depAt, arrAt,
      left: r.available_seats, fromFare: r.fare_amt };
  }
  // seat_type_value: 12 single lower, 13 single upper, 17 shared lower, 18 shared upper
  const TYPES = { 12: ['lower', 'single'], 13: ['upper', 'single'], 17: ['lower', 'pair'], 18: ['upper', 'pair'] };
  function parseLayout(d) {
    const list = v => (v || '').split(',').map(s => s.trim()).filter(Boolean);
    const nextToWoman = list(d.ladies_adjacent_seats), nextToMan = list(d.gents_adjacent_seats);
    const berths = [];
    let row = 0;
    d.rows.forEach(cells => {
      const seats = cells.filter(c => c && c.seat_number);
      if (!seats.length) return;
      const place = { 'lower-pair': 0, 'upper-pair': 0 };
      seats.forEach(c => {
        const [deck, kind] = TYPES[c.seat_type_value] || ['lower', 'single'];
        const free = !c.is_booked && !!c.fare;
        const col = c.is_last_seat ? 'rear' : kind === 'single' ? 1 : 3 + place[deck + '-pair']++;
        berths.push({
          no: c.seat_number, deck, kind, row, col, free, fare: c.fare || 0,
          takenBy: c.is_booked ? (c.passenger_title === 'Mr' ? 'man' : 'woman') : null,
          only: !free ? null
            : nextToWoman.includes(c.seat_number) && !d.allow_gents_to_book_next_to_ladies ? 'women'
            : nextToMan.includes(c.seat_number) && !d.allow_ladies_to_book_next_to_gents ? 'men' : null
        });
      });
      row++;
    });
    return { berths, taxPercent: d.service_tax || 0 };
  }

  /* ---------- Sample data in TicketSimply's shape ---------- */
  const LOW_FARE = [5, 32, 98, 135, 6, 99, 114, 113, 31, 130, 83]; // Ernakulam side stops are cheaper today
  const sampleFares = q => LOW_FARE.includes(q.from) || LOW_FARE.includes(q.to)
    ? { 12: 1499, 13: 1399, 17: 1199, 18: 1149 } : { 12: 1599, 13: 1499, 17: 1399, 18: 1349 };
  function sampleSearch(q) {
    const r = directionFor(q.from, q.to);
    if (!r) return { reservations: [] };
    const a = stop(r.dir, 'board', q.from), b = stop(r.dir, 'drop', q.to);
    const raw = p => [p.name, p.name, '', p.time, null, null, p.landmark, p.at ? 'loc:' + p.at.join(',') : '', p.id, null];
    const free = SAMPLE_LAYOUTS[r.dir].rows.flat().filter(c => c && c.seat_number && !c.is_booked && c.fare).length;
    const main = { res_id: r.dir, coach_name: '2+1, Sleeper, AC (32 seats)', dept_date_num: a.time, arr_date_num: b.time,
      fare_amt: Math.round(sampleFares(q)[18] * 1.05), available_seats: free, boarding_stages: a.points.map(raw), dropoff_stages: b.points.map(raw) };
    // A made-up second bus on Fridays and Sundays, 90 minutes later, so the bus list can be tried.
    const later = p => { const v = mins(p.time) + 90; return { ...p, time: pad(Math.floor(v / 60) % 24) + ':' + pad(v % 60) }; };
    const extra = [0, 5].includes(new Date(q.date + 'T12:00').getDay()) && mins(a.time) + 90 < 1440;
    return { reservations: !extra ? [main] : [main, { ...main, res_id: r.dir + '#2', coach_name: 'Sample extra bus, AC sleeper', fare_amt: Math.round(sampleFares(q)[18] * .9 * 1.05),
      dept_date_num: later(a).time, arr_date_num: later(b).time, boarding_stages: a.points.map(later).map(raw), dropoff_stages: b.points.map(later).map(raw) }] };
  }
  function sampleLayout(trip) {
    const d = JSON.parse(JSON.stringify(SAMPLE_LAYOUTS[trip.id.split('#')[0]])), fares = sampleFares(trip.query), rate = trip.id.includes('#') ? .9 : 1;
    d.rows.flat().forEach(c => { if (c && c.fare) c.fare = Math.round(fares[c.seat_type_value] * rate); });
    return d;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const notWired = what => { throw new Error(what + ' is not connected to TicketSimply yet.'); };

  /* ---------- Public functions ---------- */
  async function search(q) {
    const d = live() ? await post({ query: 'q2', from: String(q.from), to: String(q.to), depart: q.date, triptype: 'oneway', current_page: 1, per_page: 20 })
      : (await wait(250), sampleSearch(q));
    return (d.reservations || []).map(r => parseTrip(r, q));
  }
  async function layout(trip) {
    const q = trip.query;
    const d = live() ? await post({ query: 'q4', id: trip.id, res_id: trip.id, from: String(q.from), to: String(q.to), depart: q.date,
      triptype: 'oneway', origin_name: q.fromBitla, destination_name: q.toBitla }) : sampleLayout(trip);
    return parseLayout(d);
  }
  // LIVE: the public offers list. Until it is connected no offer is advertised, but a code can still be typed.
  const offers = () => (live() ? [] : SAMPLE_OFFERS);
  // LIVE: post query q6 with the coupon code. TicketSimply decides the discount; show its figure.
  async function coupon(code) {
    if (live()) notWired('Coupon check');
    await wait(200);
    return [...SAMPLE_OFFERS, { code: SAMPLE_REWARD.code, title: `₹${SAMPLE_REWARD.worth} off`, note: 'Your full Compass Card.', flat: SAMPLE_REWARD.worth, reward: true }].find(o => o.code === code.toUpperCase()) || null;
  }
  // LIVE: connect "Have Cash Coupon" from the current booking page. TicketSimply decides what the code is worth.
  async function cashCoupon(code) {
    if (live()) notWired('Cash coupon check');
    await wait(200);
    return code.toUpperCase() === SAMPLE_CASH.code ? { ...SAMPLE_CASH } : null;
  }
  // States and their ids, from TicketSimply's config (indian_states), read 28 Dec 2026. A state is required there.
  const STATES = [['Andaman and Nicobar Islands', 0], ['Andhra Pradesh', 1], ['Arunachal Pradesh', 2], ['Assam', 3], ['Bihar', 4], ['Chandigarh', 5], ['Chhattisgarh', 6], ['Dadra and Nagar Haveli', 7], ['Daman and Diu', 8], ['Delhi', 9], ['Goa', 10], ['Gujarat', 11], ['Haryana', 12], ['Himachal Pradesh', 13], ['Jammu & Kashmir', 14], ['Jharkhand', 15], ['Karnataka', 16], ['Kerala', 17], ['Lakshadweep', 18], ['Madhya Pradesh', 19], ['Maharashtra', 20], ['Manipur', 21], ['Meghalaya', 22], ['Mizoram', 23], ['Nagaland', 24], ['Odisha', 25], ['Puducherry', 26], ['Punjab', 27], ['Rajasthan', 28], ['Sikkim', 29], ['Tamil Nadu', 30], ['Telangana', 35], ['Tripura', 31], ['Uttar Pradesh', 33], ['Uttarakhand', 32], ['West Bengal', 34]];
  // LIVE: TicketSimply has a promotional wallet, turned off for Jacobs today. Check the mobile with an OTP before showing points.
  async function rewards() {
    if (live()) notWired('Rewards');
    await wait(200);
    return { ...SAMPLE_REWARD };
  }
  // order.contact: dial, phone, altDial, alt, email, state, address, whatsapp, gst {number, company} or null. order.payWay: an id from CONFIG.payWays.
  // order.offer: 'direct' when the 15% (CONFIG.directOff) is chosen in Select Offer, or ''. Send TicketSimply's own id for that offer.
  // order.cash: {code, worth} or null. Each berth has name, age and sex; TicketSimply's title is Mr for M and Ms for F.
  // LIVE: post query q5 with the passenger form (add send_whatsapp_sms: "on" when order.contact.whatsapp is true), then open the PayBitla payment page it returns.
  async function book(order) {
    if (live()) notWired('Booking');
    await wait(300);
    return { number: 'JTSAMPLE1', ...order };
  }
  // LIVE: post query q12 with the ticket number and the phone or email.
  async function findTicket() {
    if (live()) notWired('Ticket lookup');
    await wait(250);
    return null;
  }
  // LIVE: /api/do_cancel_ticket.json returns the exact refund. Show that figure, not this estimate.
  function cancelQuote(ticket, berths) {
    const hours = (new Date(ticket.depAt) - Date.now()) / 36e5;
    const rule = CONFIG.cancellation.find(c => hours >= c.from) || CONFIG.cancellation[CONFIG.cancellation.length - 1];
    const paid = berths.reduce((s, b) => s + b.total, 0);
    return { rule, paid, kept: paid * rule.keep / 100, refund: paid * (100 - rule.keep) / 100 };
  }
  // LIVE: query q13 for the whole ticket, q14 for some of the berths.
  async function cancel(ticket, berths) {
    if (live()) notWired('Cancellation');
    await wait(300);
    return cancelQuote(ticket, berths);
  }
  // LIVE: the current site posts these forms to three addresses. Field names are TicketSimply's.
  //   contact  -> https://jaco.ticketsimply.com/api/cms_contact_us    username, email, contact_number, message
  //   feedback -> /api/save_feedback                username, email, contact_number, subject, description, feedback_type, spam_answer
  //   agent    -> /api/get_cms_agent_registration   name, email, phone, organization, city, state, comments, spam_answer
  // The current site checks a sum (spam_answer) in the browser only. Use a server-side spam check instead.
  async function send(kind) {
    if (live()) notWired(`The ${kind} form`);
    await wait(400);
  }
  // LIVE: post query q21 with id (ticket number) and phone_number. er_code 403 means no match. Otherwise return
  // { url: '/phone-blocking-to-ebooking?ticket_number=...&phone=...' }, as the current site does.
  async function phoneBooking() {
    if (live()) notWired('Phone booking');
    await wait(400);
  }
  // The home page already asks for the bus and berths it shows. Reusing that answer for 20 seconds makes the next screen
  // open at once. A failed call, a booking or a cancellation clears it, and the server still checks every booking.
  const kept = new Map();
  const keep = (name, fn) => arg => {
    const key = name + JSON.stringify([arg.id, arg.query || arg]), old = kept.get(key);
    if (old && Date.now() - old.at < 2e4) return old.answer;
    const answer = fn(arg); kept.set(key, { at: Date.now(), answer }); answer.catch(() => kept.delete(key)); return answer;
  };
  const fresh = fn => async (...a) => { try { return await fn(...a); } finally { kept.clear(); } };
  return { search: keep('search', search), layout: keep('layout', layout), book: fresh(book), cancel: fresh(cancel), offers, coupon, cashCoupon, STATES, rewards, findTicket, send, phoneBooking, cancelQuote, directionFor, nightMinutes, parseLayout, parseTrip, pad };
})();
