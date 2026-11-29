const { response, parse, env, db, rpc, hmac, equalHex, sendTicketEmail } = require('./_shared');
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return response(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parse(event);
  if (![orderId, paymentId, signature].every(value => typeof value === 'string' && value.length < 200)) return response(400, { error: 'Payment details are incomplete.' });
  try {
    const cfg = env(); if (!cfg.keySecret) return response(503, { error: 'Checkout is not configured.' });
    if (!equalHex(hmac(`${orderId}|${paymentId}`, cfg.keySecret), signature)) return response(400, { error: 'Payment verification failed.' });
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}` } });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== orderId || payment.status !== 'captured') return response(409, { error: 'Payment is awaiting confirmation. Your ticket will be available after Razorpay confirms the payment.' });
    const [booking] = await db(`bookings?razorpay_order_id=eq.${encodeURIComponent(orderId)}&select=amount_paise,status`);
    if (!booking || Number(booking.amount_paise) !== Number(payment.amount)) return response(409, { error: 'Payment amount does not match this booking.' });
    const [ticket] = await rpc('confirm_booking', { oid: orderId, payment: paymentId });
    if (!ticket) return response(409, { error: 'Booking could not be confirmed.' });
    const emailSent = await sendTicketEmail(orderId).catch(() => false);
    return response(200, { bookingId: ticket.booking_id, ticketToken: ticket.ticket_token, emailSent });
  } catch (error) { return response(409, { error: error.message || 'Booking confirmation failed.' }); }
};
