// Glass controls: the calendar, the light under a finger, and page transitions. Loaded after app.js.
// Without this file the site still works, with the phone's own date picker.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 560px)');
  // Blur is costly on phones with 2 GB of memory or less, so they get solid surfaces.
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) document.documentElement.classList.add('solid');

  /* ---------- Touch ---------- */
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn, .chip, .swap, .x, .strip button'); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--px', e.clientX - r.left + 'px'); b.style.setProperty('--py', e.clientY - r.top + 'px');
  }, { passive: true });
  document.addEventListener('touchstart', () => {}, { passive: true }); // iPhone shows :active only when a touch listener exists
  let turns = 0;
  $('#swap').addEventListener('click', () => { $('#swap .icon').style.rotate = ++turns * 180 + 'deg'; });

  /* ---------- Moving between screens ---------- */
  // Runs after app.js has drawn the new screen. It never delays the screen or blocks a tap.
  const ORDER = ['', 'book', 'trip', 'passengers', 'pay', 'payment-failed', 'ticket'], tabs = $('.tabs');
  const here = () => location.hash.slice(1);
  function markTab() {
    const list = [...tabs.children].filter(a => !a.hidden), i = list.findIndex(a => a.hasAttribute('aria-current'));
    tabs.style.setProperty('--n', list.length); tabs.style.setProperty('--i', Math.max(0, i)); tabs.classList.toggle('none', i < 0);
  }
  let last = here();
  addEventListener('hashchange', () => {
    const now = here(), a = ORDER.indexOf(last), b = ORDER.indexOf(now); last = now;
    if (now === 'main') return;
    markTab(); if (cal.open) cal.close();
    const el = $('#view').hidden ? $('.search') : $('#view');
    if (calm.matches || !el.animate) return;
    // Berths fade in without moving, so a quick tap can't land on the one beside it.
    const x = a < 0 || b < 0 ? 0 : b > a ? 28 : -28, from = now === 'trip' ? 'none' : x ? `translateX(${x}px)` : 'translateY(8px)';
    el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  });
  markTab();

  /* ---------- Calendar ---------- */
  const input = $('#date'), field = input.closest('.field'), J = window.Jacobs, MONTHS = 12;
  const at = s => new Date(s + 'T12:00'), first = at(J.today); first.setDate(1);
  const monthOf = i => new Date(first.getFullYear(), first.getMonth() + i, 1, 12);
  const isoOf = d => `${d.getFullYear()}-${Bitla.pad(d.getMonth() + 1)}-${Bitla.pad(d.getDate())}`;
  const indexOf = s => { const d = at(s); return (d.getFullYear() - first.getFullYear()) * 12 + d.getMonth() - first.getMonth(); };
  const long = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), title = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

  // The date input stays as the one place the date is stored; app.js reads and writes it.
  const box = document.createElement('div'); box.className = 'field';
  box.innerHTML = `${icon('calendar', 24)}<span id="date-label">Date of Journey</span><button type="button" class="datebtn" aria-haspopup="dialog" aria-labelledby="date-label date-text"><span id="date-text"></span><small></small></button>`;
  field.replaceWith(box); input.hidden = true; box.append(input);
  const btn = $('.datebtn', box);
  const paintButton = () => { const v = input.value; $('#date-text').textContent = J.day(at(v)); $('small', btn).textContent = v === J.today ? 'Today' : v === J.addDays(J.today, 1) ? 'Tomorrow' : ''; };
  input.addEventListener('painted', paintButton);

  const cal = document.createElement('dialog');
  cal.className = 'cal'; cal.setAttribute('aria-labelledby', 'cal-title');
  cal.innerHTML = `<div class="handle"><div class="grab"></div><header><h2 id="cal-title" aria-live="polite"></h2><button type="button" class="x nav-m prev" aria-label="Previous month">${icon('back')}</button><button type="button" class="x nav-m next" aria-label="Next month">${icon('back')}</button><button type="button" class="x done" aria-label="Close calendar">${icon('close', 18)}</button></header></div>
    <div class="week" aria-hidden="true">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<span>${d}</span>`).join('')}</div><div class="months"></div>`;
  document.body.append(cal);
  const months = $('.months', cal);
  let shown = 0, built = false;
  function build() {
    if (built) return; built = true;
    months.innerHTML = Array.from({ length: MONTHS }, (_, i) => {
      const m = monthOf(i), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      return `<div class="days" role="group" aria-label="${title.format(m)}">${Array.from({ length: n }, (_, k) => {
        const d = new Date(m.getFullYear(), m.getMonth(), k + 1, 12), s = isoOf(d);
        return `<button type="button" data-cal="${s}" tabindex="-1" aria-label="${long.format(d)}"${k ? '' : ` style="grid-column:${d.getDay() + 1}"`}${s < J.today ? ' disabled' : ''}${s === J.today ? ' aria-current="date"' : ''}>${k + 1}</button>`;
      }).join('')}</div>`;
    }).join('');
  }
  const cell = s => $(`[data-cal="${s}"]`, months);
  function label(i) { shown = i; $('#cal-title').textContent = title.format(monthOf(i)); $('.prev', cal).disabled = i === 0; $('.next', cal).disabled = i === MONTHS - 1; }
  function go(i, smooth = true) { i = Math.max(0, Math.min(MONTHS - 1, i)); label(i); months.scrollTo({ left: i * months.clientWidth, behavior: smooth && !calm.matches ? 'smooth' : 'instant' }); }
  let settle;
  months.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { const i = Math.round(months.scrollLeft / months.clientWidth); if (i !== shown) label(i); }, 60); }, { passive: true });

  function open() {
    build();
    const old = $('[aria-pressed=true]', months); if (old) { old.removeAttribute('aria-pressed'); old.tabIndex = -1; }
    const on = cell(input.value) || cell(J.today); on.setAttribute('aria-pressed', 'true'); on.tabIndex = 0;
    if (!phone.matches) { // hangs from the field, or sits above it when there is no room below
      const r = btn.getBoundingClientRect(), h = 380, below = r.bottom + 8 + h < innerHeight || r.top < h + 80;
      cal.style.left = Math.max(12, Math.min(r.left, innerWidth - 376)) + scrollX + 'px';
      cal.style.top = (below ? r.bottom + 8 : r.top - 8 - h) + scrollY + 'px';
      cal.style.setProperty('--ox', '60px'); cal.style.setProperty('--oy', below ? '0%' : '100%');
    }
    cal.style.removeProperty('--drag'); cal.showModal();
    go(indexOf(input.value), false); on.focus({ preventScroll: true });
  }
  function pick(s) {
    const old = $('[aria-pressed=true]', months); if (old) old.removeAttribute('aria-pressed');
    cell(s).setAttribute('aria-pressed', 'true'); input.value = s; paintButton(); cal.close();
    // Let the calendar start leaving before prices and map are redrawn.
    requestAnimationFrame(() => setTimeout(() => input.dispatchEvent(new Event('change', { bubbles: true }))));
  }
  btn.addEventListener('click', open);
  btn.addEventListener('pointerenter', build, { once: true });
  (window.requestIdleCallback || (f => setTimeout(f, 600)))(build);
  cal.addEventListener('click', e => {
    if (e.target === cal) { const r = cal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cal.close(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cal) pick(b.dataset.cal); else if (b.matches('.prev')) go(shown - 1); else if (b.matches('.next')) go(shown + 1); else cal.close();
  });
  months.addEventListener('keydown', e => {
    const now = e.target.dataset.cal; if (!now) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -at(now).getDay(), End: 6 - at(now).getDay() }[e.key];
    let s = step === undefined ? null : J.addDays(now, step);
    if (e.key === 'PageUp' || e.key === 'PageDown') { const m = monthOf(indexOf(now) + (e.key === 'PageDown' ? 1 : -1)), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); m.setDate(Math.min(at(now).getDate(), n)); s = isoOf(m); }
    if (!s) return; e.preventDefault();
    if (s < J.today) s = J.today;
    const c = cell(s); if (!c) return;
    e.target.tabIndex = -1; c.tabIndex = 0; if (indexOf(s) !== shown) go(indexOf(s)); c.focus({ preventScroll: true });
  });

  // Drag the sheet: it follows the finger, and a flick or a third of its height closes it.
  const handle = $('.handle', cal); let y0 = null, y = 0, t0 = 0;
  handle.addEventListener('pointerdown', e => { if (!phone.matches || e.target.closest('button')) return; y0 = e.clientY; y = 0; t0 = e.timeStamp; handle.setPointerCapture(e.pointerId); cal.classList.add('dragging'); });
  handle.addEventListener('pointermove', e => { if (y0 === null) return; y = e.clientY - y0; cal.style.setProperty('--drag', (y > 0 ? y : y / 6) + 'px'); });
  const drop = e => { if (y0 === null) return; y0 = null; cal.classList.remove('dragging'); if (e.type === 'pointerup' && (y > cal.offsetHeight / 3 || (y > 24 && y / (e.timeStamp - t0) > .5))) cal.close(); else cal.style.setProperty('--drag', '0px'); };
  handle.addEventListener('pointerup', drop); handle.addEventListener('pointercancel', drop);
  paintButton();
})();
