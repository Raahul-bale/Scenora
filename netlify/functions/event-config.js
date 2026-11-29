const { response, db } = require('./_shared');
exports.handler = async () => {
  try {
    const data = await db('events?id=eq.year-end&select=id,title,starts_at,venue,city,map_url,sales_enabled,pass_types(id,name,price_paise,capacity,active)&pass_types.active=eq.true');
    const event = data?.[0];
    if (!event) return response(404, { error: 'Event not found.' });
    const testEvent = event.title.startsWith('[TEST]');
    const testMode = Boolean(testEvent && process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_'));
    const paymentReady = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const deliveryReady = Boolean(process.env.RAZORPAY_WEBHOOK_SECRET && process.env.RESEND_API_KEY && process.env.TICKET_EMAIL_FROM && process.env.PUBLIC_SITE_URL);
    const liveMode = Boolean(!testEvent && process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') && deliveryReady);
    const ready = Boolean(event.sales_enabled && event.pass_types.length && event.pass_types.every(p => Number.isInteger(p.capacity)) && paymentReady && (testMode || liveMode));
    return response(200, { salesEnabled: ready, testMode, event: { id: event.id, passes: event.pass_types.map(({ id, name, price_paise, capacity }) => ({ id, name, price: price_paise / 100, available: capacity })) } });
  } catch (error) { return response(503, { salesEnabled: false, error: 'Booking service is not ready.' }); }
};
