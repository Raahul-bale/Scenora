const events = [
  { id: 'year-end', title: 'The Last Light: New Year’s Eve', category: 'Nightlife', tag: 'NYE SPECIAL', day: '31', month: 'DEC', date: 'December 31, 2026', time: '8:00 PM onwards', venue: 'Hyderabad', mapUrl: 'https://maps.app.goo.gl/CpCpe4vs36m2RDtn6', city: 'Hyderabad', price: '₹900', ticketTypes: [{ id: 'general', name: 'General Pass', price: 900 }, { id: 'vip', name: 'VIP Pass', price: 1200 }, { id: 'vvip', name: 'VVIP Pass', price: 1800 }], search: 'new year eve nye countdown party music nightlife hyderabad', description: 'Close out the year with a night made for the moment. Music, a midnight countdown and a room full of people ready for what comes next.', art: 'nye' }
];

const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = Boolean(motionOK && window.gsap && window.ScrollTrigger);
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (canAnimate) gsap.registerPlugin(ScrollTrigger);
function readStorage(key, fallback) {
  try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
  catch { return fallback; }
}
function writeStorage(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be unavailable in private browsing. */ } }
const storedCity = readStorage('scenora-city', 'Hyderabad');
let currentCity = ['Hyderabad', 'All cities'].includes(storedCity) ? storedCity : 'Hyderabad';
const storedSaved = readStorage('scenora-saved', []);
let savedEvents = Array.isArray(storedSaved) ? storedSaved.filter(id => events.some(event => event.id === id)) : [];
let guestDetails = readStorage('scenora-guest', null);
if (!guestDetails || typeof guestDetails.name !== 'string' || !guestDetails.name.trim() || typeof guestDetails.email !== 'string' || !guestDetails.email.trim()) guestDetails = null;
let activeEvent = null;
let activeTicketType = null;
let salesEnabled = false;
let paymentTestMode = false;
let checkoutStep = 'details';

function artwork() { return '<img class="event-art photo-art" src="assets/events/scenora-new-year-night-party.jpg" alt="Scenora New Year Night Party" />'; }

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
  document.getElementById('dialogPrice').textContent = pass.price == null ? 'Price TBA' : formatRupees(pass.price);
  document.getElementById('salesNote').textContent = paymentTestMode && salesEnabled ? 'TEST CHECKOUT ONLY · No real charge or valid event-entry ticket.' : salesEnabled ? 'One pass includes one group QR. Add your group size at checkout.' : 'Bookings opening soon. Follow Scenora for updates.';
  const payButton = document.getElementById('payButton');
  if (payButton) { payButton.disabled = !salesEnabled; payButton.innerHTML = salesEnabled ? 'Pay securely <span>→</span>' : 'Sales opening soon'; }
  const salesClosedNote = document.getElementById('salesClosedNote');
  if (salesClosedNote) {
    salesClosedNote.textContent = paymentTestMode && salesEnabled ? 'TEST MODE · No real charge is made. Test QR tickets are not valid for event entry.' : 'Ticket sales haven’t opened yet. Your details haven’t been submitted or saved. Check back when sales are live.';
    salesClosedNote.hidden = salesEnabled && !paymentTestMode;
  }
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
    label.textContent = 'Guest details';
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
  document.getElementById('checkoutEventMeta').textContent = `${activeEvent.date} · ${pass.name} · ${activeEvent.venue}`;
  document.getElementById('checkoutTotal').textContent = pass.price == null ? 'Price to be announced' : `${formatRupees(pass.price)} total`;
  const checkoutMapLink = document.getElementById('checkoutMapLink');
  checkoutMapLink.hidden = !activeEvent.mapUrl;
  if (activeEvent.mapUrl) checkoutMapLink.href = activeEvent.mapUrl;
  const form = document.getElementById('checkoutForm');
  form.elements.name.value = guestDetails?.name || '';
  form.elements.email.value = guestDetails?.email || '';
  setCheckoutStep('details');
  document.getElementById('checkoutError').hidden = true;
  document.getElementById('salesClosedNote').textContent = paymentTestMode && salesEnabled ? 'TEST MODE · No real charge is made. Test QR tickets are not valid for event entry.' : 'Ticket sales haven’t opened yet. Your details haven’t been submitted or saved. Check back when sales are live.';
  document.getElementById('salesClosedNote').hidden = salesEnabled && !paymentTestMode;
  document.getElementById('payButton').disabled = !salesEnabled;
  document.getElementById('payButton').innerHTML = salesEnabled ? 'Pay securely <span>→</span>' : 'Sales opening soon';
  closeDialog(bookingDialog, () => showDialog(document.getElementById('checkoutDialog')));
}

function setCheckoutStep(step) {
  checkoutStep = step;
  document.getElementById('checkoutDetailsStep').hidden = step !== 'details';
  document.getElementById('checkoutReviewStep').hidden = step === 'details';
  document.querySelectorAll('[data-checkout-step]').forEach(item => {
    const active = item.dataset.checkoutStep === step;
    const done = step === 'payment' ? ['details', 'review'].includes(item.dataset.checkoutStep) : ['details', 'review'].indexOf(item.dataset.checkoutStep) < ['details', 'review'].indexOf(step);
    item.classList.toggle('current', active);
    item.classList.toggle('complete', done);
    if (active) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
  });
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
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  guestDetails = { name: String(data.get('name')).trim(), email: String(data.get('email')).trim() };
  document.getElementById('reviewName').textContent = guestDetails.name;
  document.getElementById('reviewEmail').textContent = guestDetails.email;
  document.getElementById('reviewPhone').textContent = String(data.get('phone')).trim();
  document.getElementById('reviewGroup').textContent = `${Number(data.get('guestCount'))} ${Number(data.get('guestCount')) === 1 ? 'person' : 'people'} · one QR`;
  document.getElementById('checkoutError').hidden = true;
  setCheckoutStep('review');
});
document.getElementById('editBookingDetails').addEventListener('click', () => setCheckoutStep('details'));
document.getElementById('payButton').addEventListener('click', async () => {
  if (!salesEnabled || checkoutStep !== 'review') return;
  const form = document.getElementById('checkoutForm'), data = new FormData(form), button = document.getElementById('payButton'), error = document.getElementById('checkoutError');
  error.hidden = true; button.disabled = true; button.textContent = 'Preparing secure checkout…'; setCheckoutStep('payment');
  fetch('/api/create-order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), email: data.get('email'), phone: data.get('phone'), guestCount: Number(data.get('guestCount')), passType: activeTicketType, quantity: 1 }) })
    .then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not start checkout.'); return result; })
    .then(async order => {
      if (!window.Razorpay) await new Promise((resolve, reject) => { const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.onload = resolve; script.onerror = () => reject(new Error('Secure checkout could not load.')); document.head.append(script); });
      const checkout = new Razorpay({ key: order.key, order_id: order.order_id, amount: order.amount, currency: order.currency, name: 'Scenora', description: activeEvent.title, prefill: { name: order.name, email: order.email, contact: order.phone }, theme: { color: '#f49b84' }, modal: { ondismiss: () => { button.disabled = false; button.innerHTML = 'Pay securely <span>→</span>'; setCheckoutStep('review'); } }, handler: async payment => {
        try {
          const response = await fetch('/api/verify-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payment) }), verified = await response.json();
          if (!response.ok) throw new Error(verified.error || 'Payment confirmation is pending.');
          closeDialog(document.getElementById('checkoutDialog'), () => {
            document.getElementById('ticketLink').href = `/ticket.html?token=${encodeURIComponent(verified.ticketToken)}${paymentTestMode ? '&test=1' : ''}`;
            document.getElementById('bookingReference').textContent = `SCEN-${verified.bookingId.replaceAll('-', '').slice(0, 8).toUpperCase()}`;
            const successDialog = document.getElementById('ticketSuccessDialog');
            successDialog.querySelector('h2').textContent = paymentTestMode ? 'Test payment recorded.' : 'You’re on the list.';
            successDialog.querySelector('p').textContent = paymentTestMode ? 'No real charge was made. This test booking is not valid for event entry.' : 'Your payment is confirmed. Your group ticket is ready.';
            document.getElementById('ticketEmailStatus').textContent = paymentTestMode ? 'Test mode: no ticket email will be sent.' : verified.emailSent ? 'Your QR ticket has been emailed to you.' : 'Keep this page open and save the ticket now. We’ll email the QR as soon as delivery is available.';
            showDialog(document.getElementById('ticketSuccessDialog'));
          });
        } catch (verifyError) { error.textContent = verifyError.message; error.hidden = false; button.disabled = false; setCheckoutStep('review'); }
      } });
      checkout.on('payment.failed', failure => {
        error.textContent = failure?.error?.description || 'Payment failed or was cancelled. No ticket has been issued. You can review your details and try again.';
        error.hidden = false; button.disabled = false; button.innerHTML = 'Pay securely <span>→</span>'; setCheckoutStep('review');
      });
      checkout.open();
    })
    .catch(orderError => { error.textContent = orderError.message; error.hidden = false; button.disabled = false; setCheckoutStep('review'); })
    .finally(() => { if (salesEnabled && checkoutStep !== 'payment') { button.disabled = false; button.innerHTML = 'Pay securely <span>→</span>'; } });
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
fetch('/api/event-config').then(response => response.json()).then(config => {
  salesEnabled = Boolean(config.salesEnabled);
  paymentTestMode = Boolean(config.testMode);
  if (config.event?.passes?.length) {
    const event = events.find(item => item.id === config.event.id);
    if (event) event.ticketTypes = config.event.passes.map(pass => ({ id: pass.id, name: pass.name, price: pass.price }));
  }
  if (activeEvent) updateTicketTotal();
}).catch(() => { salesEnabled = false; });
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
