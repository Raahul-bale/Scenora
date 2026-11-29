const token = new URLSearchParams(location.search).get('token');
let testTicket = new URLSearchParams(location.search).get('test') === '1';
const statusLine = document.getElementById('status');
if (!token || !/^[0-9a-f-]{36}$/i.test(token)) statusLine.textContent = 'This ticket link is invalid.';
else fetch(`/api/ticket?token=${encodeURIComponent(token)}`).then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Ticket not found.'); testTicket = testTicket || Boolean(result.testMode); return result.ticket; }).then(ticket => {
  document.getElementById('event').textContent = ticket.event_title;
  document.getElementById('date').textContent = new Date(ticket.starts_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  document.getElementById('pass').textContent = ticket.pass_name;
  document.getElementById('guest').textContent = ticket.guest_name;
  document.getElementById('venue').textContent = ticket.venue;
  document.getElementById('ref').textContent = `SCEN-${ticket.booking_id.replaceAll('-', '').slice(0, 8).toUpperCase()}`;
  document.getElementById('group').textContent = `This pass admits ${ticket.guest_count} ${ticket.guest_count === 1 ? 'guest' : 'guests'}. Show this QR at the entrance.`;
  document.getElementById('map').hidden = !ticket.map_url; if (ticket.map_url) document.getElementById('map').href = ticket.map_url;
  new QRCode(document.getElementById('qr'), { text: location.href, width: 210, height: 210, correctLevel: QRCode.CorrectLevel.M });
  if (testTicket) document.querySelector('.eyebrow').textContent = 'TEST TICKET · NOT FOR ENTRY';
  statusLine.textContent = testTicket ? 'Razorpay test payment · not valid for event entry' : ticket.checked_in ? 'Already checked in' : 'Payment verified · Ready for entry';
}).catch(error => { statusLine.textContent = error.message; statusLine.className = 'error'; });
