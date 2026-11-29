const crypto = require('node:crypto');

function response(statusCode, body, extra = {}) {
  return { statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra }, body: JSON.stringify(body) };
}
function parse(event) { try { return JSON.parse(event.body || '{}'); } catch { return {}; } }
function env() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Booking service is not configured.');
  return { url: SUPABASE_URL.replace(/\/$/, ''), service: SUPABASE_SERVICE_ROLE_KEY, keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET };
}
async function db(path, options = {}) {
  const cfg = env();
  const result = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...options, headers: { apikey: cfg.service, Authorization: `Bearer ${cfg.service}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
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
  const userRes = await fetch(`${cfg.url}/auth/v1/user`, { headers: { apikey: cfg.service, Authorization: `Bearer ${token}` } });
  if (!userRes.ok) return null;
  const user = await userRes.json();
  const admins = await db(`organizers?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`);
  return admins?.length ? user : null;
}
module.exports = { response, parse, env, db, rpc, hmac, equalHex, adminUser };
