const { response, db } = require('./_shared');
exports.handler = async event => {
  const token = event.queryStringParameters?.token;
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) return response(400, { error: 'Ticket link is invalid.' });
  try {
    const rows = await db(`rpc/get_ticket`, { method: 'POST', body: JSON.stringify({ token }) });
    if (!rows?.length) return response(404, { error: 'Ticket not found.' });
    const markers = await db(`payment_events?booking_id=eq.${encodeURIComponent(rows[0].booking_id)}&event_type=eq.test_order_created&select=id&limit=1`);
    return response(200, { ticket: rows[0], testMode: markers.length > 0 });
  } catch { return response(404, { error: 'Ticket not found.' }); }
};
