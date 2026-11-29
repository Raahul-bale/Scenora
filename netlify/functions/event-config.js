const { response, db } = require('./_shared');
exports.handler = async () => {
  try {
    const data = await db('events?id=eq.year-end&select=id,title,starts_at,venue,city,map_url,sales_enabled,pass_types(id,name,price_paise,capacity,active)&pass_types.active=eq.true');
    const event = data?.[0];
    if (!event) return response(404, { error: 'Event not found.' });
    const ready = Boolean(event.sales_enabled && event.pass_types.length && event.pass_types.every(p => Number.isInteger(p.capacity)) && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET && process.env.RESEND_API_KEY && process.env.TICKET_EMAIL_FROM && process.env.PUBLIC_SITE_URL);
    return response(200, { salesEnabled: ready, event: { id: event.id, passes: event.pass_types.map(({ id, name, price_paise, capacity }) => ({ id, name, price: price_paise / 100, available: capacity })) } });
  } catch (error) { return response(503, { salesEnabled: false, error: 'Booking service is not ready.' }); }
};
