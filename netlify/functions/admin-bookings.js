const { response, adminUser, db } = require('./_shared');
exports.handler = async event => {
  if (event.httpMethod !== 'GET') return response(405, { error: 'Method not allowed.' });
  try {
    if (!await adminUser(event)) return response(403, { error: 'Organizer access required.' });
    const bookings = await db('bookings?event_id=eq.year-end&select=id,name,email,phone,pass_type_id,quantity,guest_count,amount_paise,status,checked_in_at,created_at&order=created_at.desc');
    const testRows = await db('payment_events?event_type=eq.test_order_created&select=booking_id');
    const testIds = new Set(testRows.map(row => row.booking_id));
    bookings.forEach(booking => { booking.test_mode = testIds.has(booking.id); });
    return response(200, { bookings });
  } catch { return response(503, { error: 'Could not load bookings.' }); }
};
