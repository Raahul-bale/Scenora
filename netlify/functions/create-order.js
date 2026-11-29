const { response, parse, env, db, rpc } = require('./_shared');
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return response(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  const body = parse(event);
  const name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), phone = String(body.phone || '').trim();
  const passType = String(body.passType || ''), quantity = Number(body.quantity || 1), guestCount = Number(body.guestCount || 1);
  if (name.length < 2 || name.length > 60 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[0-9+ ()-]{8,16}$/.test(phone) || !['general','vip','vvip'].includes(passType) || quantity !== 1 || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 30) return response(400, { error: 'Check your name, email, mobile number and group size.' });
  try {
    const cfg = env(); if (!cfg.keyId || !cfg.keySecret) return response(503, { error: 'Checkout is not configured yet.' });
    const testKey = cfg.keyId.startsWith('rzp_test_'), liveKey = cfg.keyId.startsWith('rzp_live_');
    const [eventConfig] = await db('events?id=eq.year-end&select=title,sales_enabled');
    const testEvent = Boolean(eventConfig?.title?.startsWith('[TEST]'));
    if (!eventConfig?.sales_enabled || (testKey && !testEvent) || (liveKey && testEvent) || (!testKey && !liveKey)) return response(403, { error: 'Checkout is not enabled for this event/payment mode.' });
    if (liveKey && (!cfg.webhookSecret || !cfg.resendKey || !cfg.emailFrom || !cfg.siteUrl)) return response(503, { error: 'Live checkout is missing its webhook or ticket-email configuration.' });
    const [hold] = await rpc('reserve_pass', { eid: 'year-end', pid: passType, qty: quantity, guests: guestCount, pname: name, pemail: email, pphone: phone });
    if (cfg.keyId.startsWith('rzp_test_')) {
      try { await db('payment_events', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ provider_event_id: `test-order-${hold.booking_id}`, booking_id: hold.booking_id, event_type: 'test_order_created', payload: { test_mode: true } }) }); }
      catch (error) { await rpc('release_booking', { bid: hold.booking_id }).catch(() => {}); throw error; }
    }
    if (!Number.isInteger(Number(hold?.amount_paise)) || Number(hold.amount_paise) < 100) {
      await rpc('release_booking', { bid: hold.booking_id }).catch(() => {});
      return response(400, { error: 'The payment amount must be at least ₹1.00.' });
    }
    const orderRes = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: hold.amount_paise, currency: 'INR', receipt: String(hold.booking_id).replaceAll('-', '').slice(0, 40), notes: { booking_id: hold.booking_id } }) });
    const order = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok || !order.id || Number(order.amount) !== Number(hold.amount_paise) || order.currency !== 'INR') {
      await rpc('release_booking', { bid: hold.booking_id }).catch(() => {});
      return response(500, { error: 'Payment provider could not create checkout. Please try again.' });
    }
    try { await rpc('set_booking_order', { bid: hold.booking_id, oid: order.id }); }
    catch (error) { await rpc('release_booking', { bid: hold.booking_id }).catch(() => {}); throw error; }
    return response(200, { key: cfg.keyId, order_id: order.id, amount: order.amount, currency: order.currency, bookingId: hold.booking_id, name, email, phone });
  } catch (error) { return response(500, { error: error.message || 'Could not start checkout.' }); }
};
