const { response, env, db, rpc, hmac, equalHex, sendTicketEmail } = require('./_shared');
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return response(405, { error: 'Method not allowed.' });
  try {
    const cfg = env(); const signature = event.headers?.['x-razorpay-signature'];
    if (!cfg.webhookSecret || !signature || !equalHex(hmac(event.body || '', cfg.webhookSecret), signature)) return response(401, { error: 'Invalid webhook signature.' });
    const payload = JSON.parse(event.body || '{}'); const type = payload.event;
    if (type === 'payment.captured') {
      const payment = payload.payload?.payment?.entity;
      const orderId = payment?.order_id, paymentId = payment?.id;
      if (orderId && paymentId) {
        const [booking] = await db(`bookings?razorpay_order_id=eq.${encodeURIComponent(orderId)}&select=amount_paise`);
        if (!booking || Number(booking.amount_paise) !== Number(payment.amount) || payment.status !== 'captured') return response(400, { error: 'Payment does not match a booking.' });
        await rpc('confirm_booking', { oid: orderId, payment: paymentId });
        if (!await sendTicketEmail(orderId)) return response(503, { error: 'Ticket email delivery is pending; retry this webhook.' });
      }
    }
    return response(200, { received: true });
  } catch { return response(400, { error: 'Webhook processing failed.' }); }
};
