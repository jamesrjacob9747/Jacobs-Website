// Drawings used on the site: the coach, its berths, the hero scene and the Compass Card.
window.Art = (() => {
  // Side view of a two-deck AC sleeper, 320 x 100.
  const coach = () => {
    const win = (y, h) => Array.from({ length: 6 }, (_, i) => { const x = 22 + i * 42; return `<rect x="${x}" y="${y}" width="36" height="${h}" rx="4" fill="#ffd76a"/><path d="M${x} ${y + 4}q0-4 4-4h8q-2 ${h / 2}-8 ${h - 3}h-4z" fill="#f4b400"/><path d="M${x + 36} ${y + 4}q0-4-4-4h-8q2 ${h / 2} 8 ${h - 3}h4z" fill="#f4b400"/>`; }).join('');
    return `<g><path d="M10 88V16Q10 6 20 6h262q18 0 22 18l8 40v24z" fill="#fff"/><path d="M10 62h301l1 8H10z" fill="#1b4f9c"/><path d="M10 72h302v4H10z" fill="#f4b400"/>${win(13, 19)}${win(38, 19)}
      <path d="M278 13h6q12 0 15 13l6 31h-27z" fill="#16407f"/><path d="M284 17h3q8 0 10 10l2 8z" fill="#8db6f2"/><circle cx="308" cy="79" r="3.6" fill="#f4b400"/><rect x="8" y="76" width="4" height="8" rx="1" fill="#d7263d"/>
      ${[62, 92, 262].map(x => `<circle cx="${x}" cy="88" r="12" fill="#111"/><circle cx="${x}" cy="88" r="5" fill="#b4b8bf"/>`).join('')}</g>`;
  };
  const stars = (n, w, h) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 137.5) % w}" cy="${(i * 61.8) % h}" r="${i % 4 ? 1 : 1.7}" fill="#fff" opacity="${i % 3 ? .45 : .85}"/>`).join('');
  // The night drive along the foot of the home page header.
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#071327" stroke-linecap="round"><path d="M0 0q4-28 0-58" stroke-width="4"/><path d="M0-58q-16-12-30 2M0-58q-8-18-24-18M0-58q16-12 30 2M0-58q8-18 24-18M0-58q-14 2-20 18M0-58q14 2 20 18" stroke-width="4.5"/></g>`;
  const scene = () => `<svg class="scene" viewBox="0 0 1600 190" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><radialGradient id="dawn" cx=".5" cy="1" r=".9"><stop stop-color="#ffd76a"/><stop offset=".35" stop-color="#f4b400" stop-opacity=".75"/><stop offset="1" stop-color="#f4b400" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="1500" cy="150" rx="460" ry="150" fill="url(#dawn)"/><circle cx="1500" cy="74" r="30" fill="#ffe9a8"/>
    <path d="M0 130q160-70 330-20t330-10 330 14 330-10 280-24v110H0z" fill="#123566"/><path d="M0 160q200-60 420-16t420-8 420 10 340-22v66H0z" fill="#0b2347"/>
    ${palm(180, 172, .9)}${palm(230, 176, .66)}${palm(760, 172, .8)}${palm(1130, 172, 1)}${palm(1186, 176, .7)}${palm(1530, 172, .95)}
    <path d="M0 170h1600v20H0z" fill="#071327"/><path d="M0 181h1600" stroke="#f4b400" stroke-width="2" stroke-dasharray="26 22" opacity=".8"/>
    <g class="drive"><g transform="translate(830 88) scale(.88)">${coach()}<path d="M312 74l110-14v36z" fill="#ffe9a8" opacity=".3"/></g></g></svg>`;
  const views = {
    outside: () => `<svg viewBox="0 0 400 240" aria-hidden="true"><path fill="#0f2c59" d="M0 0h400v240H0z"/>${stars(26, 400, 110)}<path d="M0 150q90-50 200-14t200-16v120H0z" fill="#0b2347"/><path fill="#071327" d="M0 200h400v40H0z"/><g transform="translate(34 104) scale(1.04)">${coach()}</g></svg>`,
    inside: () => { // looking down the aisle: one berth on the left, two on the right, two decks
      const L = (y1, y2, y3, y4) => `<path d="M0 ${y1}L150 ${y2}V${y3}L0 ${y4}z" fill="#c9d9f0"/><path d="M0 ${y4}L150 ${y3}v6L0 ${y4 + 16}z" fill="#1b4f9c"/>`;
      const R = (y1, y2, y3, y4) => `<path d="M400 ${y1}L232 ${y2}V${y3}L400 ${y4}z" fill="#c9d9f0"/><path d="M400 ${y4}L232 ${y3}v6l168 ${y4 - y3 + 10}z" fill="#1b4f9c"/>`;
      return `<svg viewBox="0 0 400 240" aria-hidden="true"><path fill="#e9f0fa" d="M0 0h400v240H0z"/><path d="M150 40h82v132h-82z" fill="#16407f"/><path d="M150 172h82l70 68H70z" fill="#4f5358"/><path d="M186 172h10l8 68h-26z" fill="#767b83"/><path d="M0 0h400L232 40h-82z" fill="#fff"/><path d="M178 0h30l-6 40h-20z" fill="#ffe9a8"/>
      ${L(26, 56, 88, 78)}${L(130, 108, 146, 176)}${R(26, 56, 88, 78)}${R(130, 108, 146, 176)}
      ${[[18, 40, 34], [70, 50, 28], [112, 58, 22], [18, 138, 34], [70, 128, 28], [112, 122, 22]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${w * .5}" rx="5" fill="#fff"/>`).join('')}
      ${[[348, 40, 34], [300, 50, 28], [264, 58, 22], [348, 138, 34], [300, 128, 28], [264, 122, 22]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${w * .5}" rx="5" fill="#fff"/>`).join('')}
      <path d="M150 40v132M232 40v132" stroke="#f4b400" stroke-width="5"/></svg>`; },
    berth: () => `<svg viewBox="0 0 400 240" aria-hidden="true"><path fill="#e9f0fa" d="M0 0h400v240H0z"/><rect x="60" y="26" width="280" height="104" rx="14" fill="#0f2c59"/><circle cx="276" cy="62" r="17" fill="#ffe9a8"/><circle cx="268" cy="57" r="15" fill="#0f2c59"/>${`<g transform="translate(70 34)">${stars(14, 170, 60)}</g>`}<path d="M60 116q80-34 150-10t130-8v18q0 14-14 14H74q-14 0-14-14z" fill="#0b2347"/>
      <path d="M44 12h58q-6 70-34 128H44zM356 12h-58q6 70 34 128h24z" fill="#1b4f9c"/><path d="M62 12q0 70-12 128M82 12q-2 66-22 120M338 12q0 70 12 128M318 12q2 66 22 120" stroke="#16407f" stroke-width="3" fill="none"/><path d="M30 10h340" stroke="#111" stroke-width="5" stroke-linecap="round"/>
      <path d="M0 176h400v64H0z" fill="#1b4f9c"/><rect x="0" y="158" width="400" height="34" rx="10" fill="#fff"/><rect x="24" y="134" width="96" height="36" rx="16" fill="#c9d9f0"/><path d="M168 156h232v40H168q-14-20 0-40z" fill="#f4b400"/></svg>`
  };
  // Compass Card: eight points, clockwise from north. `n` of them are lit.
  const compass = (n, size = 120) => `<svg class="compass" viewBox="-60 -60 120 120" width="${size}" height="${size}" role="img" aria-label="${n} of 8 points lit"><circle r="57" fill="none" stroke="var(--line)" stroke-width="2"/>${Array.from({ length: 8 }, (_, i) => {
    const main = i % 2 === 0, lit = i < n, fill = lit ? (main ? ['#D7263D', '#F4B400', 'var(--logo-blue)', 'var(--ink)'][i / 2] : 'var(--link)') : 'none';
    return `<path class="${lit ? 'lit' : ''}" style="--i:${i}" transform="rotate(${i * 45})" d="${main ? 'M0-52 8-15 0-5-8-15z' : 'M0-40 6-15 0-7-6-15z'}" fill="${fill}" stroke="${lit ? 'none' : 'var(--ink-2)'}" stroke-width="1.5" stroke-dasharray="3 3"/>`; }).join('')}</svg>`;
  // Front of the coach, for "Why travel with Jacobs"
  const front = () => `<svg viewBox="0 0 260 220" aria-hidden="true"><circle cx="130" cy="112" r="104" fill="#0f2c59"/><g transform="translate(46 20)">${stars(16, 168, 70)}</g><path d="M30 142q50-34 100-12t100-8q-8 60-54 84-46 20-92 0-40-22-54-64z" fill="#0b2347"/><path d="M36 176h188q-34 40-94 40t-94-40z" fill="#071327"/>
    <path d="M78 186V62q0-16 16-16h72q16 0 16 16v124z" fill="#fff"/><path d="M88 60h84v34H88z" fill="#ffd76a"/><path d="M88 60h16q-2 22-16 32zM172 60h-16q2 22 16 32z" fill="#f4b400"/><path d="M86 100h88v40H86z" fill="#16407f"/><path d="M96 104h26l-14 32H92z" fill="#8db6f2" opacity=".5"/><path d="M78 146h104v12H78z" fill="#1b4f9c"/><path d="M78 158h104v4H78z" fill="#f4b400"/><circle cx="92" cy="173" r="7" fill="#ffe9a8"/><circle cx="168" cy="173" r="7" fill="#ffe9a8"/><rect x="110" y="167" width="40" height="11" rx="3" fill="#111"/><rect x="84" y="186" width="20" height="12" rx="3" fill="#111"/><rect x="156" y="186" width="20" height="12" rx="3" fill="#111"/><path d="M78 96h-10v18h6M182 96h10v18h-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <rect x="113" y="141" width="34" height="23" rx="5" fill="#fff"/><g transform="translate(117 143.5) scale(.07)"><path fill="#1b4f9c" d="M0 0H374L326 80H280.4L164 274 133 222 148.8 196 161.3 216.8 259 54H314L330 27H53L69 54H122L137.6 80H48z"/><path fill="#d7263d" d="M134 54H223L127.8 213 68.4 114H98.4L125.3 158.8 172.6 80H149.6z"/></g></svg>`;
  return { front, coach, scene, views, compass, stars };
})();
