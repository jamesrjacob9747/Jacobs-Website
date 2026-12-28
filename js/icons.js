// Line icons drawn for this site (24 px grid, 1.8 px stroke to match medium-weight text).
window.icon = (name, size = 22) => {
  const p = {
    ticket: '<path d="M4 7h16v3.2a1.9 1.9 0 0 0 0 3.6V17H4v-3.2a1.9 1.9 0 0 0 0-3.6zM14 7v10" />',
    bus: '<rect x="4.5" y="4" width="15" height="13.5" rx="2.5"/><path d="M4.5 12h15M8 17.5V20M16 17.5V20M8 14.8h.01M16 14.8h.01"/>',
    home: '<path d="M4 11.2 12 4.5l8 6.700M6 9.800V19.500h12V9.800M10 19.500v-5h4v5"/>',
    photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.700" cy="9.800" r="1.500"/><path d="m4 17 4.500-4 3 2.500 4-4 5 4.500"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.300v5M12 7.900h.01"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.5 2.2c-.8.4-1.2.9-1.2 1.8M12 16.4h.01"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3.5"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4M8.5 14h.01M12 14h.01M15.5 14h.01"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    swap: '<path d="M8 4v15M8 19l-3.5-3.5M8 19l3.5-3.5M16 20V5M16 5l-3.5 3.5M16 5l3.5 3.5"/>',
    pin: '<path d="M12 21s6.5-5.7 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.3 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    phone: '<path d="M6 4h3.2l1.5 4-2 1.5a11 11 0 0 0 5.8 5.8l1.5-2 4 1.5V18a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 4 6.2 2 2 0 0 1 6 4z"/>',
    moon: '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
    wheel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.7 11 10 11.5M20.3 11 14 11.5M12 14v6.4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chat: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 4v-4H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5zM8 9.5h8M8 12.3h5"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
    camera: '<path d="M4 7.5 15.5 4l2 6L6 13.500zM17 8l3-.5M8.500 13v4.500H4M4 15v5"/>',
    star: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
    bed: '<path d="M3.5 18v-7M3.5 15h17v3M20.5 15v-1.5a3 3 0 0 0-3-3H10V15"/><circle cx="6.7" cy="12" r="1.5"/>',
    plug: '<path d="M9 3.5V8M15 3.5V8M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21"/>',
    blanket: '<path d="M4 6h16v12H4zM4 10h16M8 14h8"/>',
    lamp: '<path d="M8 4h8l3 8H5zM12 12v8M8.5 20h7"/>',
    drop: '<path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z"/>',
    tagline: '<path d="M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01"/>',
    woman: '<circle cx="12" cy="6" r="2.8"/><path d="M12 9.5 7.5 17h9zM10.3 17v4M13.7 17v4"/>',
    rupee: '<path d="M7 5h10M7 9h10M7 5h3.5a4 4 0 0 1 0 8H7l7 7"/>',
    undo: '<path d="M4.5 9.5h10a5 5 0 0 1 0 10H9M8.5 5.5l-4 4 4 4"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>'
  }[name];
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
};
