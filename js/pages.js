// The pages behind the footer links: offers, schedules, gallery, testimonials, about, contact, feedback,
// questions, terms, privacy, agents and confirming a phone booking. app.js opens them by their #name.
// Words for the terms and privacy pages are in js/legal.js. Numbers, address, photos and videos are in js/config.js.
window.Pages = ({ $, $$, view, esc, clock, today, state, setPair, stopLists, reviewCards, refundRows, ready, say }) => {
  const num = p => p.replace(/(\d{5})(\d{5})/, '$1 $2'), tel = p => `<a href="tel:+91${p}">${num(p)}</a>`, mail = m => `<a href="mailto:${m}">${m}</a>`;
  const sample = CONFIG.mode === 'sample', off = CONFIG.directOff, book = CONFIG.book;
  const page = (title, lead, body, cls = '') => { view.innerHTML = `<div class="wrap page ${cls}"><h1 tabindex="-1">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${body}</div>`; ready(); };
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* ---------- Offers ---------- */
  function offers() {
    const b = CONFIG.banners.find(x => x.from <= today && today <= x.to);
    const place = (name, yes) => `<li class="${yes ? 'yes' : ''}">${icon(yes ? 'check' : 'close', 20)}<span>${name}<span class="sr">: ${yes ? 'discount' : 'no discount'}</span></span></li>`;
    page('Offers', off ? '' : 'There is no offer today. Check again soon.', `${off ? `<section class="offer"><div><h2><b>${off}% off</b> all year</h2><p>When you book with us directly. No code needed.</p><a class="btn" href="#book">Search Buses</a></div>
      <ul>${place('This website', true)}${book.whatsapp ? place('WhatsApp', true) : ''}${book.phone ? place('Phone call', true) : ''}${book.redbus ? place('redBus') : ''}${book.makemytrip ? place('MakeMyTrip') : ''}</ul></section>` : ''}
      ${b ? `<figure class="poster"><img src="${esc(b.image)}" alt="${esc(b.alt)}" loading="lazy"></figure>` : ''}`);
  }

  /* ---------- Schedules ---------- */
  let way = 'north';
  const at = s => (s.points[0] || s).time, END = { north: ['Changanassery', 'Vellarikundu'], south: ['Vellarikundu', 'Changanassery'] };
  const ends = dir => { const r = ROUTES.find(x => x.dir === dir), by = (a, b) => Bitla.nightMinutes(at(a)) - Bitla.nightMinutes(at(b)); return [[...r.board].sort(by)[0], [...r.drop].sort(by).pop()]; };
  const long = dir => { const [a, b] = ends(dir), m = Bitla.nightMinutes(at(b)) - Bitla.nightMinutes(at(a)); return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  function schedules() {
    const card = dir => { const [a, b] = ends(dir); return `<li class="run-card"><div class="run-ends"><p><b>${clock(at(a))}</b>${esc(a.city)}</p><i>${long(dir)}</i><p><b>${clock(at(b))}</b>${esc(b.city)}</p></div><button type="button" class="btn" data-run="${dir}">See Berths<span class="sr"> to ${esc(b.city)}</span></button></li>`; };
    page('Bus schedule', 'One bus each way, every night. AC sleeper, 32 berths.', `<ul class="runs">${card('north')}${card('south')}</ul>
      <div class="times-head"><div><h2>Every stop</h2><p class="lead">Tap a stop to start your trip there.</p></div><div class="segmented" role="group" aria-label="Direction">${['north', 'south'].map(d => `<button type="button" data-sched="${d}">To ${END[d][1]}</button>`).join('')}</div></div><div class="stops open" id="sched"></div>`);
    paintSched();
  }
  function paintSched() { $$('[data-sched]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sched === way)); $('#sched').innerHTML = stopLists(way); }

  /* ---------- Gallery, testimonials, about ---------- */
  function gallery() {
    const shots = CONFIG.photos.map(p => `<figure>${p.src ? `<img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy">` : Art.views[p.art]()}<figcaption>${esc(p.alt)}</figcaption></figure>`).join('');
    const clips = CONFIG.videos.map(v => `<figure><video src="${esc(v.src)}" ${v.poster ? `poster="${esc(v.poster)}"` : ''} controls playsinline preload="none"></video><figcaption>${esc(v.title)}</figcaption></figure>`).join('');
    page('Gallery', CONFIG.photos.some(p => !p.src) ? 'Drawings of our coach. Photos are coming soon.' : 'Our coach, inside and out.', `<div class="gallery">${shots}</div>${clips ? `<h2>Videos</h2><div class="gallery">${clips}</div>` : ''}`);
  }
  function testimonials() {
    const real = CONFIG.reviews.length || CONFIG.ratings.length;
    page('Testimonials', real ? 'From people who travelled with us.' : sample ? 'Empty until Jacobs Travels sends real reviews. Customers never see these blank cards.' : 'Reviews from our passengers will show here.',
      `${real || sample ? `<div class="reviews boxed">${reviewCards()}</div>` : ''}<div class="next"><h2>Travelled with us?</h2><p>Tell us how it went.</p><a class="btn" href="#feedback">Give Feedback</a></div>`);
  }
  function about() {
    const towns = new Set(ROUTES.flatMap(r => [...r.board, ...r.drop]).map(s => s.id)).size;
    page('About us', 'Jacobs Travels runs a sleeper bus every night between Changanassery and Vellarikundu. Your comfort comes first.', `<div class="about-art">${Art.scene()}</div>
      <ul class="figures"><li><b>${towns}</b>towns</li><li><b>32</b>berths in each coach</li><li><b>${long('north')}</b>end to end</li><li><b>2</b>buses a night, one each way</li></ul>
      <ul class="why-list">${[['bed', 'Comfort', 'An AC coach with full-length berths, so you can sleep on the way.'], ['wheel', 'Safety', 'We choose drivers who take safety seriously and follow the rules.'], ['pin', 'Live tracking', 'See where the bus is while you wait at your stop.'],
        ['chat', 'Support', 'Tell us about a problem and we will solve it as fast as we can.'], ['rupee', 'Fair prices', off ? `${off}% off all year when you book with us directly.` : 'We keep our fares reasonable.']].map(([i, h, p]) => `<li><span class="tile">${icon(i, 26)}</span><div><h2>${h}</h2><p>${p}</p></div></li>`).join('')}
        <li><span class="tile">${icon('phone', 26)}</span><div><h2>Talk to us</h2><p>${tel(CONFIG.phone)}<br><a href="#contact">All contact details</a></p></div></li></ul>`);
  }

  /* ---------- Forms ---------- */
  // Each field: id, label, options. `need` is what we say when it is empty.
  const TOPICS = [['2', 'Suggestion'], ['4', 'Complaint'], ['5', 'Question'], ['6', 'Compliment'], ['7', 'Payment or refund']]; // the numbers are TicketSimply's feedback types
  const F = {
    name: ['Your name', { auto: 'name', need: 'Enter your name.' }],
    phone: ['Mobile number', { auto: 'tel-national', mode: 'numeric', max: 10, need: 'Enter your mobile number.' }],
    email: ['Email', { auto: 'email', type: 'email', mode: 'email', need: 'Enter your email.' }],
    topic: ['What is it about?', { choose: TOPICS, need: 'Choose one.' }],
    message: ['Message', { rows: 5, max: 512, need: 'Write your message.' }],
    agency: ['Agency name', { auto: 'organization' }], city: ['City', { auto: 'address-level2' }], state: ['State', { auto: 'address-level1' }],
    comments: ['Comments', { rows: 3, max: 512 }],
    ticket: ['Ticket number', { caps: true, need: 'Enter your ticket number.' }]
  };
  function field(id, full) {
    const [label, o] = F[id], same = `id="f-${id}" name="${id}" aria-describedby="e-${id}" ${o.need ? 'required' : ''} ${o.max ? `maxlength="${o.max}"` : ''}`;
    const box = o.choose ? `<select ${same}><option value="">Choose</option>${o.choose.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`
      : o.rows ? `<textarea ${same} rows="${o.rows}"></textarea>`
      : `<input ${same} type="${o.type || 'text'}" autocomplete="${o.auto || 'off'}" ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.caps ? 'autocapitalize="characters"' : ''}>`;
    return `<div class="${full ? 'full' : ''}"><label class="field">${label}${o.need ? '' : ' <span class="opt">(optional)</span>'}${box}</label><p class="error" id="e-${id}"></p></div>`;
  }
  const form = (kind, title, fields, button) => `<form class="person ask-form" data-form="${kind}" novalidate>${title ? `<h2 tabindex="-1">${title}</h2>` : ''}<div class="fields">${fields.map(id => field(id, kind !== 'agent' && ['email', 'topic'].includes(id))).join('')}</div><p class="error" role="alert"></p><button class="btn wide">${button}</button></form>`;
  const DONE = {
    contact: ['Message sent', 'Thank you. We will get back to you.'], feedback: ['Feedback sent', 'Thank you. It helps us run a better bus.'],
    agent: ['Registration sent', 'Thank you. We will contact you within 24 hours.'], phone: ['Booking found', 'Next, you confirm it on our secure page.']
  };
  const wrong = (id, v) => { const o = F[id][1]; return !v ? o.need || '' : id === 'phone' && !/^[6-9]\d{9}$/.test(v) ? 'Enter a 10-digit mobile number.' : id === 'email' && !/^\S+@\S+\.[a-z]{2,}$/i.test(v) ? 'Check the email. It should look like name@example.com.' : ''; };
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form, data = {}; let bad = null;
    [...f.elements].filter(i => i.name).forEach(i => { const v = data[i.name] = i.value.trim(), msg = wrong(i.name, v); $('#e-' + i.name).textContent = msg; i.setAttribute('aria-invalid', !!msg); if (msg && !bad) bad = i; });
    if (bad) return void bad.focus();
    const btn = $('.btn', f), alert = $('[role=alert]', f), text = btn.textContent; btn.disabled = true; btn.textContent = 'Sending'; alert.textContent = '';
    try {
      const next = await (kind === 'phone' ? Bitla.phoneBooking(data) : Bitla.send(kind, data));
      if (next && next.url) return void (location.href = next.url);
      if (!f.isConnected) return;
      const [h, p] = DONE[kind], box = document.createElement('div'); box.className = 'empty sent';
      box.innerHTML = `<span class="tile">${icon('check', 26)}</span><h2 tabindex="-1">${h}</h2><p>${p}</p>${sample ? '<p class="fine">This is a preview, so nothing was sent.</p>' : ''}<a class="btn quiet" href="#book">Back to Home</a>`;
      f.replaceWith(box); $('h2', box).focus();
    } catch (err) { console.error(err); btn.disabled = false; btn.textContent = text; alert.textContent = kind === 'phone' ? `We couldn't find that booking. Check both numbers, or call ${num(CONFIG.phone)}.` : `It wasn't sent. Try again, or call ${num(CONFIG.phone)}.`; }
  });

  /* ---------- Contact, feedback, agents, phone booking ---------- */
  function contact(toForm) {
    const row = (i, h, body) => `<li><span class="tile">${icon(i, 24)}</span><div><h2>${h}</h2><p>${body}</p></div></li>`;
    page('Contact us', '', `<div class="contact"><ul class="ways-in">
      ${row('phone', 'Book or ask about a trip', tel(CONFIG.phone))}${row('rupee', 'Payment problems', `${tel(CONFIG.paymentPhone)}<br>${mail(CONFIG.paymentEmail)}`)}
      ${row('pin', 'Our office', `${esc(CONFIG.address).replace(', Kottayam', '<br>Kottayam')}<br>${tel(CONFIG.officePhone)}<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Jacobs Travels, ' + CONFIG.address)}" target="_blank" rel="noopener">Open in Maps<span class="sr">, opens in a new tab</span></a>`)}${row('mail', 'Email', mail(CONFIG.email))}</ul>
      ${form('contact', 'Send a message', ['name', 'phone', 'email', 'message'], 'Send Message')}</div>`);
    if (toForm) { const h = $('.ask-form h2', view); h.scrollIntoView(); h.focus({ preventScroll: true }); }
  }
  const feedback = () => page('Feedback', 'Tell us what went well or what we should fix.', form('feedback', '', ['topic', 'message', 'name', 'phone', 'email'], 'Send Feedback'), 'narrow');
  const agentLogin = () => page('Agents', '', `<div class="pair-cards"><section class="empty"><span class="tile">${icon('ticket', 26)}</span><h2>Agent login</h2><p>Book berths for your customers.</p><a class="btn" href="${CONFIG.agentUrl}">Go to Secure Login</a></section>
      <section class="empty"><span class="tile">${icon('star', 26)}</span><h2>New agent?</h2><p>Register and we will contact you within 24 hours.</p><a class="btn quiet" href="#agent-registration">Register as an Agent</a></section></div>`);
  const agentRegistration = () => page('Agent registration', '', `<ol class="three"><li>Send your details.</li><li>We contact you within 24 hours.</li><li>You get your login ID and password.</li></ol>${form('agent', '', ['name', 'phone', 'email', 'agency', 'city', 'state', 'comments'], 'Send Registration')}
      <p>Already an agent? <a href="#agent-login">Agent login</a></p>`, 'narrow');
  const phoneBooking = () => page('Confirm phone booking', 'Booked by phone? Confirm your berth here.', `${form('phone', '', ['ticket', 'phone'], 'Find My Booking')}<p>No ticket number? Call ${tel(CONFIG.phone)}</p>`, 'narrow');

  /* ---------- Questions ---------- */
  function faqs() {
    const have = CONFIG.amenities.filter(a => a.sure && !a.some).map(a => a.label.toLowerCase()), few = CONFIG.amenities.filter(a => a.sure && a.some).map(a => a.some), call = `Call ${tel(CONFIG.phone)}`, ways = book.whatsapp ? 'Call or WhatsApp' : 'Call';
    const groups = [
      ['Before you book', [
        ['What is on the bus?', `${list(have).replace(/^./, c => c.toUpperCase())}.${few.length ? ` Some coaches also have ${list(few)}.` : ''} There is no Wi-Fi or TV.`],
        ['Do I need an account?', 'No. Search for a bus and book.'],
        ['Does it cost more to book online?', off ? `No. You get ${off}% off when you book on this website.` : 'No.'],
        ['How early can I book?', 'About 30 days before you travel.'],
        ['Can I book by phone?', `Yes. ${ways} ${tel(book.phone || CONFIG.phone)}.${off ? ` You get the same ${off}% off.` : ''}`],
        ['Why do prices differ on one bus?', 'Some berths cost more than others. The berth map shows the price of each one.'],
        ['Can women choose a berth beside a woman?', 'Yes. Turn on Booking for Women when you search. A berth beside a woman is kept for women.'],
        ['Do children need a ticket?', 'A child above 5 needs a full ticket.']]],
      ['Your ticket', [
        ['Do I need to print it?', 'No. Show the ticket on your phone with a valid photo ID.'],
        ['What is an M-Ticket?', 'It is the SMS you get after you book. It counts as your ticket.'],
        ['What must I carry?', 'Your ticket message and a valid photo ID. You cannot board without them.'],
        ['My ticket did not come. What do I do?', `Open <a href="#manage">Manage Bookings</a> with your ticket number and mobile. If you still can't see it, ${call.replace('Call', 'call')}.`],
        ['I gave the wrong mobile number.', `${call} and we will help you get your ticket.`],
        ['Why do you need my mobile number?', 'We send your ticket to it.'],
        ['Can I get a receipt for my office?', `Yes. Write to ${mail('support@ticketsimply.com')}.`]]],
      ['Changes and refunds', [
        ['How do I cancel?', 'Open <a href="#manage">Manage Bookings</a>. You see your refund before you confirm.'],
        ['How much do I get back?', `<span class="cuts">${CONFIG.cancellation.map(c => `<span>${c.label}<b>${c.keep === 100 ? 'No refund' : 100 - c.keep + '% back'}</b></span>`).join('')}</span>`],
        ['Can I change my travel date?', `Yes. ${call}. You get the full amount as a code by email, to use on a new ticket within 5 hours. If the new ticket costs less, the difference is not refunded.`],
        ['What if you cancel the bus?', 'We tell you before the trip.'],
        ['I paid but got no ticket.', `Call payment support on ${tel(CONFIG.paymentPhone)} or write to ${mail(CONFIG.paymentEmail)}.`]]],
      ['On the day', [
        ['How do I track the bus?', `Tracking starts 1 hour before your boarding time. Use the link in your SMS, or open <a href="${CONFIG.trackUrl}">Track the Bus</a>. Your family can use the link too.`],
        ['Will you message me about delays?', 'Yes. You get SMS updates on where the bus is and any delay.'],
        ['My bus leaves after midnight. Which date do I pick?', 'Pick the date on the clock at your stop. For 2:00 AM on Tuesday, choose Tuesday and reach the stop on Monday night.']]]
    ];
    page('Questions and answers', '', `<div class="faq groups">${groups.map(([h, qa]) => `<section><h2>${h}</h2>${qa.map(([q, a]) => `<details><summary>${q}</summary><div>${a}</div></details>`).join('')}</section>`).join('')}</div>
      <div class="next"><h2>Still not sure?</h2><p>Call ${tel(CONFIG.phone)} or send us a message.</p><a class="btn" href="#contact-us">Send a Message</a></div>`);
  }

  /* ---------- Terms and privacy ---------- */
  function legal(title, parts) {
    const toc = parts.map(([h], i) => `<li><button type="button" data-jump="s${i}">${h}</button></li>`).join('');
    page(title, '', `<div class="legal"><details class="toc" ${innerWidth > 900 ? 'open' : ''}><summary>On this page</summary><ul>${toc}</ul></details><div>${parts.map(([h, body], i) => `<section id="s${i}"><h2 tabindex="-1">${h}</h2>${body}</section>`).join('')}</div></div>`);
  }
  const terms = () => legal('Terms and conditions', [...LEGAL.terms, ['Cancellation charges', `<ul class="back-list">${refundRows()}</ul><p class="fine">Counted from the time the bus leaves your own stop.</p>`]]);
  const cancellation = () => { terms(); const h = $('.legal section:last-child h2', view); h.scrollIntoView(); h.focus({ preventScroll: true }); };
  const privacy = () => legal('Privacy policy', LEGAL.privacy.map(([h, b], i) => [i ? h : 'About this policy', b]));

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-run], [data-sched], [data-jump]'); if (!t) return;
    const d = t.dataset;
    if (d.sched) { way = d.sched; paintSched(); }
    if (d.jump) { const h = $(`#${d.jump} h2`); if (innerWidth <= 900) t.closest('details').open = false; h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); }
    if (d.run) { const [a, b] = ends(d.run); setPair(a.id, b.id); location.hash = 'trip'; }
  });

  // #name: [title in the browser tab, what it draws, the menu item it belongs to]
  return {
    offers: ['Offers', offers, ''], schedules: ['Bus schedule', schedules, ''], gallery: ['Gallery', gallery, 'gallery'], testimonials: ['Testimonials', testimonials, 'about-us'], 'about-us': ['About us', about, 'about-us'],
    contact: ['Contact us', () => contact(false), 'contact'], 'contact-us': ['Contact us', () => contact(true), 'contact'], feedback: ['Feedback', feedback, 'contact'], faqs: ['Questions and answers', faqs, 'help'],
    'terms-and-conditions': ['Terms and conditions', terms, 'help'], 'cancellation-policy': ['Cancellation policy', cancellation, 'help'], 'privacy-policy': ['Privacy policy', privacy, 'help'], 'agent-login': ['Agents', agentLogin, 'help'], 'agent-registration': ['Agent registration', agentRegistration, 'help'], 'confirm-phone-booking': ['Confirm phone booking', phoneBooking, 'manage']
  };
};
