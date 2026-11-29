const events = [
  { id: 'year-end', title: 'The Last Light: New Year’s Eve', category: 'Nightlife', tag: 'NYE SPECIAL', day: '31', month: 'DEC', date: 'December 31, 2026', time: '8:00 PM onwards', venue: 'Mumbai', mapUrl: 'https://maps.app.goo.gl/CpCpe4vs36m2RDtn6', city: 'Mumbai', price: '₹900', ticketTypes: [{ id: 'general', name: 'General Pass', price: 900 }, { id: 'vip', name: 'VIP Pass', price: 1200 }, { id: 'vvip', name: 'VVIP Pass', price: 1800 }], search: 'new year eve nye countdown party music nightlife', description: 'Close out the year with a night made for the moment. Music, a midnight countdown and a room full of people ready for what comes next.', art: 'nye' },
  { id: 'after-hours', title: 'After Hours: House Sessions', category: 'Music', tag: 'LIVE MUSIC', day: '06', month: 'DEC', date: 'December 6, 2026', time: '7:30 PM', venue: 'Bandra, Mumbai', city: 'Mumbai', price: '₹799', search: 'house dj electronic music nightlife', description: 'A late-night gathering built around good sound, good energy and a dance floor that keeps moving.', art: 'house' },
  { id: 'table-talk', title: 'Table for Everyone', category: 'Food & drink', tag: 'FOOD & DRINK', day: '12', month: 'DEC', date: 'December 12, 2026', time: '6:00 PM', venue: 'Lower Parel, Mumbai', city: 'Mumbai', price: '₹1,200', search: 'dinner food community supper club', description: 'Come curious, leave with new favourites. A shared-table evening celebrating the many flavours of Mumbai.', art: 'table' },
  { id: 'open-air', title: 'Somewhere in the Sun', category: 'Experiences', tag: 'OUTDOORS', day: '14', month: 'DEC', date: 'December 14, 2026', time: '4:00 PM', venue: 'Juhu, Mumbai', city: 'Mumbai', price: '₹599', search: 'sunset outdoors beach wellness', description: 'An easy Sunday afternoon with open skies, a little movement and nowhere else you need to be.', art: 'sun' },
  { id: 'film-club', title: 'The Scene: Open Air Cinema', category: 'Culture', tag: 'CULTURE', day: '19', month: 'DEC', date: 'December 19, 2026', time: '7:00 PM', venue: 'Worli, Mumbai', city: 'Mumbai', price: '₹499', search: 'film movies cinema culture outdoor', description: 'A film night for people who love the big screen, the shared silence and the conversation after.', art: 'film' },
  { id: 'sound-check', title: 'Soundcheck: Indie Nights', category: 'Music', tag: 'LIVE MUSIC', day: '20', month: 'DEC', date: 'December 20, 2026', time: '8:00 PM', venue: 'Andheri, Mumbai', city: 'Mumbai', price: '₹699', search: 'indie live band music gig', description: 'Meet your new favourite band at an intimate live show featuring independent sounds from around the city.', art: 'indie' }
];

const palettes = {
  nye: ['#f06573', '#fdaf8b', '#783e83'], house: ['#7061d8', '#ec628f', '#1d234a'],
  table: ['#ee8a57', '#f2c17a', '#793c44'], sun: ['#f1bb62', '#ec715d', '#475876'],
  film: ['#8d6cae', '#e56c7d', '#252142'], indie: ['#408d92', '#f2bd7a', '#322d51']
};
const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = Boolean(motionOK && window.gsap && window.ScrollTrigger);
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (canAnimate) gsap.registerPlugin(ScrollTrigger);
function readStorage(key, fallback) {
  try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
  catch { return fallback; }
}
function writeStorage(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be unavailable in private browsing. */ } }
const storedCity = readStorage('scenora-city', 'Mumbai');
let currentCity = ['Mumbai', 'All cities'].includes(storedCity) ? storedCity : 'Mumbai';
const storedSaved = readStorage('scenora-saved', []);
let savedEvents = Array.isArray(storedSaved) ? storedSaved.filter(id => events.some(event => event.id === id)) : [];
let guestDetails = readStorage('scenora-guest', null);
if (!guestDetails || typeof guestDetails.name !== 'string' || !guestDetails.name.trim() || typeof guestDetails.email !== 'string' || !guestDetails.email.trim()) guestDetails = null;
let activeEvent = null;
let activeTicketType = null;
let ticketQuantity = 1;

function artwork(id) {
  if (id === 'nye') return '<img class="event-art photo-art" src="assets/events/scenora-new-year-night-party.jpg" alt="Scenora New Year Night Party" />';
  const [a, b, c] = palettes[id];
  const words = { nye: 'MAKE IT COUNT', house: 'FEEL THE SOUND', table: 'PASS THE PLATE', sun: 'OUT OF OFFICE', film: 'LIGHTS DOWN', indie: 'TURN IT UP' };
  return `<svg class="event-art" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g-${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="r-${id}"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="480" height="360" fill="url(#g-${id})"/><circle cx="${id === 'table' ? 130 : 325}" cy="${id === 'nye' ? 135 : 110}" r="${id === 'nye' ? 108 : 82}" fill="url(#r-${id})" opacity=".8"/><path d="M0 286 Q105 194 210 280 T480 255 V360 H0Z" fill="${c}" opacity=".42"/><path d="M0 316 Q118 242 255 306 T480 286 V360 H0Z" fill="#17151c" opacity=".3"/><g fill="none" stroke="#fff" stroke-opacity=".36"><circle cx="240" cy="180" r="${id === 'nye' ? 130 : 150}"/><ellipse cx="240" cy="180" rx="210" ry="64" transform="rotate(-24 240 180)"/><ellipse cx="240" cy="180" rx="205" ry="56" transform="rotate(31 240 180)"/></g><g fill="#fff" opacity=".85"><circle cx="88" cy="96" r="2"/><circle cx="395" cy="72" r="3"/><circle cx="397" cy="224" r="2"/><circle cx="126" cy="230" r="2"/></g><text x="240" y="185" text-anchor="middle" fill="#fff" font-family="Manrope,sans-serif" font-weight="800" font-size="${id === 'nye' ? 26 : 21}" letter-spacing="3">${words[id]}</text></svg>`;
}

let selectedCategory = 'all';
const grid = document.getElementById('eventGrid');
const bookingDialog = document.getElementById('bookingDialog');
const noticeDialog = document.getElementById('noticeDialog');
const nav = document.querySelector('.main-nav');

function updateSavedCount() {
  const count = savedEvents.length;
  document.getElementById('savedCount').textContent = count;
  document.querySelector('.saved-filter').setAttribute('aria-label', `Show saved events, ${count} saved`);
}
function formatRupees(value) { return `₹${new Intl.NumberFormat('en-IN').format(value)}`; }
function getTicketTypes(event) {
  if (event.ticketTypes?.length) return event.ticketTypes;
  return [{ id: 'general', name: 'General Pass', price: Number(event.price.replace(/[^\d]/g, '')) }];
}
function updateTicketTotal() {
  if (!activeEvent) return;
  const pass = getTicketTypes(activeEvent).find(item => item.id === activeTicketType) || getTicketTypes(activeEvent)[0];
  document.getElementById('dialogPrice').textContent = pass.price == null ? 'Price TBA' : `${formatRupees(pass.price * ticketQuantity)} total`;
  document.getElementById('ticketQuantity').textContent = ticketQuantity;
  document.getElementById('ticketMinus').disabled = ticketQuantity <= 1;
  document.getElementById('ticketPlus').disabled = ticketQuantity >= 10;
}
function updateGuestDetails() {
  const label = document.getElementById('signInLabel');
  const heading = document.getElementById('accountHeading');
  const copy = document.getElementById('accountCopy');
  const nameInput = document.querySelector('#guestForm [name="name"]');
  const emailInput = document.querySelector('#guestForm [name="email"]');
  const clearButton = document.getElementById('clearGuest');
  if (guestDetails) {
    label.textContent = `Hi, ${guestDetails.name.split(' ')[0]}`;
    heading.textContent = `Good to see you, ${guestDetails.name.split(' ')[0]}.`;
    copy.textContent = guestDetails.email;
    nameInput.value = guestDetails.name;
    emailInput.value = guestDetails.email;
    clearButton.hidden = false;
    document.querySelector('#guestForm button[type="submit"]').textContent = 'Update guest details';
  } else {
    label.textContent = 'Sign in';
    heading.textContent = 'Come as you are.';
    copy.textContent = 'Save your name on this device for a smoother guest booking preview.';
    nameInput.value = '';
    emailInput.value = '';
    clearButton.hidden = true;
    document.querySelector('#guestForm button[type="submit"]').textContent = 'Continue as guest';
  }
}
function showNotice(title, copy) {
  document.getElementById('noticeTitle').textContent = title;
  document.getElementById('noticeCopy').textContent = copy;
  showDialog(noticeDialog);
}

function openCheckout() {
  if (!activeEvent) return;
  const pass = getTicketTypes(activeEvent).find(item => item.id === activeTicketType) || getTicketTypes(activeEvent)[0];
  document.getElementById('checkoutEventTitle').textContent = activeEvent.title;
  document.getElementById('checkoutEventMeta').textContent = `${activeEvent.date} · ${pass.name} × ${ticketQuantity} · ${activeEvent.venue}`;
  document.getElementById('checkoutTotal').textContent = pass.price == null ? 'Price to be announced' : `${formatRupees(pass.price * ticketQuantity)} total`;
  const checkoutMapLink = document.getElementById('checkoutMapLink');
  checkoutMapLink.hidden = !activeEvent.mapUrl;
  if (activeEvent.mapUrl) checkoutMapLink.href = activeEvent.mapUrl;
  const form = document.getElementById('checkoutForm');
  form.elements.name.value = guestDetails?.name || '';
  form.elements.email.value = guestDetails?.email || '';
  closeDialog(bookingDialog, () => showDialog(document.getElementById('checkoutDialog')));
}

function updateNav(id) {
  document.querySelectorAll('.main-nav a').forEach(link => {
    const active = link.hash === `#${id}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function wireCard(card, index, filtered) {
  card.addEventListener('click', event => {
    const saveButton = event.target.closest('.event-save');
    if (saveButton) {
      const id = card.dataset.event;
      if (savedEvents.includes(id)) savedEvents = savedEvents.filter(savedId => savedId !== id);
      else savedEvents = [...savedEvents, id];
      writeStorage('scenora-saved', savedEvents);
      updateSavedCount();
      saveButton.classList.toggle('saved', savedEvents.includes(id));
      saveButton.setAttribute('aria-pressed', String(savedEvents.includes(id)));
      saveButton.textContent = savedEvents.includes(id) ? '♥' : '♡';
      if (canAnimate) gsap.fromTo(saveButton, { scale: 1 }, { scale: 1.22, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out' });
      if (selectedCategory === 'saved') updateFilteredEvents();
      return;
    }
    openEvent(card.dataset.event);
  });
  card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openEvent(card.dataset.event);
    }
  });
  if (!canAnimate) return;
  if (filtered) {
    gsap.fromTo(card, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .34, delay: index * .035, ease: 'power2.out' });
  } else {
    gsap.fromTo(card, { y: 22, opacity: 0 }, {
      y: 0, opacity: 1, duration: .5, delay: index * .055, ease: 'power2.out', immediateRender: false,
      scrollTrigger: { trigger: card, start: 'top 94%', once: true }
    });
  }
  if (canHover) {
    const art = card.querySelector('.event-art');
    card.addEventListener('pointerenter', () => {
      gsap.to(card, { y: -4, duration: .24, ease: 'power2.out', overwrite: true });
      gsap.to(art, { scale: 1.055, duration: .45, ease: 'power2.out', overwrite: true });
    });
    card.addEventListener('pointerleave', () => {
      gsap.to(card, { y: 0, duration: .3, ease: 'power2.out', overwrite: true });
      gsap.to(art, { scale: 1, duration: .42, ease: 'power2.out', overwrite: true });
    });
  }
}

function renderEvents({ filtered = false } = {}) {
  if (canAnimate) {
    ScrollTrigger.getAll().filter(trigger => trigger.trigger && grid.contains(trigger.trigger)).forEach(trigger => trigger.kill());
  }
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const day = document.getElementById('dateSelect').value;
  const shown = events.filter(event =>
    (currentCity === 'All cities' || event.city === currentCity) &&
    (selectedCategory === 'saved' ? savedEvents.includes(event.id) : selectedCategory === 'all' || event.category.toLowerCase().includes(selectedCategory) || (selectedCategory === 'wellness' && event.category === 'Experiences')) &&
    (!query || `${event.title} ${event.category} ${event.venue} ${event.search}`.toLowerCase().includes(query)) &&
    (day === 'all' || event.day === '31')
  );
  grid.innerHTML = shown.map(event => `<article class="event-card" tabindex="0" role="button" aria-label="View ${event.title}" data-event="${event.id}"><div class="event-image">${artwork(event.art)}<div class="event-date"><small>${event.month}</small>${event.day}</div><button class="event-save${savedEvents.includes(event.id) ? ' saved' : ''}" aria-label="${savedEvents.includes(event.id) ? 'Remove saved event' : 'Save event'}" aria-pressed="${savedEvents.includes(event.id)}" type="button">${savedEvents.includes(event.id) ? '♥' : '♡'}</button><span class="image-tag">${event.tag}</span></div><div class="event-details"><div class="event-type">${event.category}</div><h3 class="event-title">${event.title}</h3><div class="event-meta"><span>${event.date}</span><span class="dot"></span><span>${event.venue.split('·')[0].trim()}</span></div><div class="event-price">${event.price} <small>onwards</small></div></div></article>`).join('');
  const emptyState = document.getElementById('emptyState');
  emptyState.hidden = shown.length > 0;
  if (!shown.length) emptyState.textContent = selectedCategory === 'saved' ? 'No saved events yet. Tap the heart on an event to keep it here.' : `No events in ${currentCity} match those filters yet. Try another city or search.`;
  if (canAnimate && filtered && !emptyState.hidden) gsap.fromTo(emptyState, { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out' });
  grid.querySelectorAll('.event-card').forEach((card, index) => wireCard(card, index, filtered));
}

function updateFilteredEvents() {
  if (!canAnimate) return renderEvents();
  gsap.killTweensOf(grid);
  gsap.to(grid, {
    opacity: 0, y: 7, duration: .14, ease: 'power1.in', overwrite: true,
    onComplete: () => {
      renderEvents({ filtered: true });
      gsap.fromTo(grid, { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out', clearProps: 'opacity,transform' });
    }
  });
}

function showDialog(dialog) {
  dialog.showModal();
  if (canAnimate) gsap.fromTo(dialog, { opacity: 0, y: 12, scale: .99 }, { opacity: 1, y: 0, scale: 1, duration: .25, ease: 'power2.out', clearProps: 'transform' });
}

function closeDialog(dialog, afterClose) {
  if (!dialog.open) return;
  const close = () => {
    dialog.close();
    if (canAnimate) gsap.set(dialog, { clearProps: 'opacity,transform' });
    if (afterClose) afterClose();
  };
  if (canAnimate) gsap.to(dialog, { opacity: 0, y: 7, scale: .995, duration: .16, ease: 'power1.in', onComplete: close });
  else close();
}

function openEvent(id) {
  const event = events.find(item => item.id === id);
  if (!event) return;
  activeEvent = event;
  ticketQuantity = 1;
  const ticketTypes = getTicketTypes(event);
  activeTicketType = ticketTypes[0].id;
  document.getElementById('ticketOptions').innerHTML = ticketTypes.map((pass, index) => `<button type="button" class="ticket-option${index === 0 ? ' selected' : ''}" data-ticket-type="${pass.id}" aria-pressed="${index === 0}"><span><strong>${pass.name}</strong><small>Event entry pass</small></span><strong>${pass.price == null ? 'Price TBA' : formatRupees(pass.price)}</strong></button>`).join('');
  document.getElementById('dialogArt').innerHTML = artwork(event.art);
  document.getElementById('dialogCategory').textContent = `${event.category} · ${event.tag}`;
  document.getElementById('dialogTitle').textContent = event.title;
  document.getElementById('dialogMeta').textContent = `${event.date} · ${event.time}`;
  document.getElementById('dialogVenue').textContent = event.venue;
  const mapLink = document.getElementById('dialogMapLink');
  mapLink.hidden = !event.mapUrl;
  if (event.mapUrl) mapLink.href = event.mapUrl;
  document.getElementById('dialogDescription').textContent = event.description;
  updateTicketTotal();
  showDialog(bookingDialog);
}

document.querySelectorAll('.category').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.category').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  selectedCategory = button.dataset.category;
  updateFilteredEvents();
}));
document.getElementById('searchButton').addEventListener('click', () => document.getElementById('events').scrollIntoView({ behavior: motionOK ? 'smooth' : 'auto' }));
document.getElementById('searchInput').addEventListener('input', updateFilteredEvents);
document.getElementById('dateSelect').addEventListener('change', updateFilteredEvents);
document.getElementById('signInButton').addEventListener('click', () => { updateGuestDetails(); showDialog(document.getElementById('accountDialog')); });
document.getElementById('cityButton').addEventListener('click', () => showDialog(document.getElementById('cityDialog')));
document.querySelectorAll('.city-option').forEach(button => {
  button.setAttribute('aria-pressed', String(button.dataset.city === currentCity));
  button.addEventListener('click', () => {
    currentCity = button.dataset.city;
    writeStorage('scenora-city', currentCity);
    document.getElementById('currentCity').textContent = currentCity;
    document.querySelectorAll('.city-option').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    updateFilteredEvents();
    closeDialog(document.getElementById('cityDialog'));
  });
});
document.getElementById('currentCity').textContent = currentCity;
document.getElementById('checkoutButton').addEventListener('click', openCheckout);
document.getElementById('ticketOptions').addEventListener('click', event => {
  const option = event.target.closest('.ticket-option');
  if (!option) return;
  activeTicketType = option.dataset.ticketType;
  document.querySelectorAll('.ticket-option').forEach(button => {
    const selected = button === option;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  updateTicketTotal();
});
document.getElementById('ticketMinus').addEventListener('click', () => { ticketQuantity = Math.max(1, ticketQuantity - 1); updateTicketTotal(); });
document.getElementById('ticketPlus').addEventListener('click', () => { ticketQuantity = Math.min(10, ticketQuantity + 1); updateTicketTotal(); });
document.getElementById('guestForm').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  guestDetails = { name: String(data.get('name')).trim(), email: String(data.get('email')).trim() };
  writeStorage('scenora-guest', guestDetails);
  updateGuestDetails();
  closeDialog(document.getElementById('accountDialog'), () => showNotice('Guest details saved', 'Your name and email are saved in this browser for the booking preview. This is not a verified account.'));
});
document.getElementById('clearGuest').addEventListener('click', () => {
  guestDetails = null;
  try { localStorage.removeItem('scenora-guest'); } catch { /* Storage can be unavailable in private browsing. */ }
  updateGuestDetails();
});
document.getElementById('checkoutForm').addEventListener('submit', event => {
  event.preventDefault();
  closeDialog(document.getElementById('checkoutDialog'), () => showNotice('Payment isn’t connected yet', 'No payment was taken and no ticket was issued. Connect Scenora to a payment provider to accept real bookings.'));
});
document.querySelectorAll('[data-notice-title]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showNotice(link.dataset.noticeTitle, link.dataset.noticeCopy);
}));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(dialog); });
  dialog.querySelectorAll('.dialog-close').forEach(button => button.addEventListener('click', event => { event.preventDefault(); closeDialog(dialog); }));
});
document.getElementById('noticeOkay').addEventListener('click', () => closeDialog(noticeDialog));

const menuButton = document.getElementById('menuToggle');
menuButton.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  menuButton.setAttribute('aria-expanded', String(opening));
  menuButton.setAttribute('aria-label', opening ? 'Close menu' : 'Open menu');
  menuButton.textContent = opening ? '×' : '☰';
  if (opening) {
    nav.classList.add('open');
    if (canAnimate) gsap.fromTo(nav, { opacity: 0, y: -7 }, { opacity: 1, y: 0, duration: .2, ease: 'power2.out', clearProps: 'transform,opacity' });
  } else if (canAnimate) {
    gsap.to(nav, { opacity: 0, y: -5, duration: .14, ease: 'power1.in', onComplete: () => { nav.classList.remove('open'); gsap.set(nav, { clearProps: 'opacity,transform' }); } });
  } else nav.classList.remove('open');
});

nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  updateNav(link.hash.slice(1));
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
  menuButton.textContent = '☰';
}));

updateSavedCount();
updateGuestDetails();
renderEvents();
if (canAnimate) {
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  intro.from('.site-header', { y: -14, opacity: 0, duration: .48 })
    .from('.hero-copy .eyebrow', { y: 10, opacity: 0, duration: .34 }, '-=.16')
    .from('.hero-title-line:first-child', { y: 24, opacity: 0, duration: .48 }, '-=.08')
    .from('.hero-title-line:last-child', { y: 24, opacity: 0, duration: .52 }, '-=.28')
    .from('.hero-copy p, .hero-copy .button', { y: 12, opacity: 0, duration: .4, stagger: .08 }, '-=.24')
    .from('.sun-disc', { scale: .94, opacity: 0, duration: .72, ease: 'power2.out' }, '-=.66')
    .from('.hero-pill', { y: 8, opacity: 0, duration: .32 }, '-=.45');
  gsap.fromTo('.orbit', { scale: .96, opacity: 0 }, { scale: 1, opacity: .55, duration: .7, stagger: .08, delay: .24, ease: 'power2.out' });
  gsap.to('.sun-disc', { y: -5, duration: 5.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  gsap.to('.scroll-progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .3 } });
  gsap.fromTo('.search-row', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out', scrollTrigger: { trigger: '.search-row', start: 'top 92%', once: true } });
  gsap.fromTo('.section-heading > *', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: '.section-heading', start: 'top 88%', once: true } });
  gsap.fromTo('.category', { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .3, stagger: .04, ease: 'power2.out', scrollTrigger: { trigger: '.category-list', start: 'top 92%', once: true } });
  gsap.fromTo('.manifesto > *:not(.manifesto-decoration)', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .48, stagger: .08, ease: 'power2.out', scrollTrigger: { trigger: '.manifesto', start: 'top 82%', once: true } });
  gsap.fromTo('.manifesto-decoration', { rotation: -12, scale: .92, opacity: 0 }, { rotation: 0, scale: 1, opacity: 1, duration: .75, ease: 'power2.out', scrollTrigger: { trigger: '.manifesto', start: 'top 78%', once: true } });
  if (canHover) {
    const moveSunX = gsap.quickTo('.sun-disc', 'x', { duration: .6, ease: 'power2.out' });
    document.querySelector('.hero').addEventListener('pointermove', event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      moveSunX(x * 8);
    });
    document.querySelector('.hero').addEventListener('pointerleave', () => moveSunX(0));
  }
  [['discover', document.getElementById('discover')], ['events', document.getElementById('events')], ['about', document.getElementById('about')]].forEach(([id, section]) => {
    ScrollTrigger.create({ trigger: section, start: 'top 48%', end: 'bottom 48%', onToggle: self => { if (self.isActive) updateNav(id); } });
  });
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
