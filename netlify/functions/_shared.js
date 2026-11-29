const crypto = require('node:crypto');

function response(statusCode, body, extra = {}) {
  return { statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra }, body: JSON.stringify(body) };
}
function parse(event) { try { return JSON.parse(event.body || '{}'); } catch { return {}; } }
function env() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_PUBLISHABLE_KEY, SUPABASE_ANON_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, RESEND_API_KEY, TICKET_EMAIL_FROM, PUBLIC_SITE_URL } = process.env;
  const secret = SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !secret) throw new Error('Booking service is not configured.');
  return { url: SUPABASE_URL.replace(/\/$/, ''), service: secret, publishable: SUPABASE_PUBLISHABLE_KEY || SUPABASE_ANON_KEY, keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET, resendKey: RESEND_API_KEY, emailFrom: TICKET_EMAIL_FROM, siteUrl: PUBLIC_SITE_URL?.replace(/\/$/, '') };
}
async function db(path, options = {}) {
  const cfg = env();
  const result = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...options, headers: { apikey: cfg.service, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const text = await result.text();
  let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!result.ok) throw new Error(data?.message || data?.hint || 'Booking database request failed.');
  return data;
}
async function rpc(name, args) { return db(`rpc/${name}`, { method: 'POST', body: JSON.stringify(args) }); }
function hmac(value, secret) { return crypto.createHmac('sha256', secret).update(value).digest('hex'); }
function equalHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b)) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
async function adminUser(event) {
  const token = (event.headers?.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const cfg = env();
  if (!cfg.publishable) return null;
  const userRes = await fetch(`${cfg.url}/auth/v1/user`, { headers: { apikey: cfg.publishable, Authorization: `Bearer ${token}` } });
  if (!userRes.ok) return null;
  const user = await userRes.json();
  const admins = await db(`organizers?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`);
  return admins?.length ? user : null;
}
function htmlEscape(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
async function sendTicketEmail(orderId) {
  const cfg = env();
  if (!cfg.resendKey || !cfg.emailFrom || !cfg.siteUrl) return false;
  const [booking] = await db(`bookings?razorpay_order_id=eq.${encodeURIComponent(orderId)}&select=id,ticket_token,name,email,guest_count,amount_paise,status,ticket_email_sent_at,pass_type_id,event_id`);
  if (!booking || booking.status !== 'paid' || booking.ticket_email_sent_at) return Boolean(booking?.ticket_email_sent_at);
  const [event] = await db(`events?id=eq.${encodeURIComponent(booking.event_id)}&select=title,starts_at,venue,map_url`);
  const [pass] = await db(`pass_types?id=eq.${encodeURIComponent(booking.pass_type_id)}&select=name`);
  const ref = `SCEN-${booking.id.replaceAll('-', '').slice(0, 8).toUpperCase()}`;
  const ticketUrl = `${cfg.siteUrl}/ticket.html?token=${encodeURIComponent(booking.ticket_token)}`;
  const date = event?.starts_at ? new Date(event.starts_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' }) : '';
  const safe = { name: htmlEscape(booking.name), event: htmlEscape(event?.title), date: htmlEscape(date), venue: htmlEscape(event?.venue), pass: htmlEscape(pass?.name), ref: htmlEscape(ref), group: htmlEscape(booking.guest_count), amount: htmlEscape(new Intl.NumberFormat('en-IN').format(booking.amount_paise / 100)), url: htmlEscape(ticketUrl), map: event?.map_url ? htmlEscape(event.map_url) : '' };
  const html = `<div style="font-family:Arial,sans-serif;color:#211d25;max-width:560px;margin:auto"><div style="background:#17151c;color:white;padding:22px 26px;font-size:24px;font-weight:700">scenora<span style="color:#ff957b">.</span></div><div style="padding:26px"><p style="color:#827b85;font-size:11px;letter-spacing:1.5px">BOOKING CONFIRMED</p><h1 style="font-size:27px">You're on the list, ${safe.name}.</h1><p>Payment received. Keep this email or save your QR ticket to your phone before you arrive.</p><div style="background:#f7f3ef;padding:18px;border-radius:10px"><b>${safe.event}</b><p>${safe.date}<br>${safe.venue}</p><p>${safe.pass} · ${safe.group} guest(s)<br>Paid: ₹${safe.amount}<br>Booking ref: <b>${safe.ref}</b></p>${safe.map ? `<a href="${safe.map}">Open venue map</a>` : ''}</div><p style="margin:24px 0"><a href="${safe.url}" style="background:#f49b84;color:#211d25;text-decoration:none;padding:14px 20px;border-radius:30px;font-weight:bold">Open your QR ticket</a></p><p style="font-size:13px;color:#716b75">One QR admits the whole group on this booking and is valid for one scan. Please arrive together with the QR ready.</p><p style="font-size:12px;color:#827b85">Need help? Reply to this email with your booking reference.</p></div></div>`;
  const sent = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `scenora-ticket-${booking.id}` }, body: JSON.stringify({ from: cfg.emailFrom, to: [booking.email], subject: `Your Scenora ticket · ${ref}`, html }) });
  if (!sent.ok) return false;
  await db(`bookings?id=eq.${encodeURIComponent(booking.id)}`, { method: 'PATCH', body: JSON.stringify({ ticket_email_sent_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } });
  return true;
}
module.exports = { response, parse, env, db, rpc, hmac, equalHex, adminUser, sendTicketEmail };
