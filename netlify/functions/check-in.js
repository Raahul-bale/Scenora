const { response, parse, adminUser, rpc } = require('./_shared');
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return response(405, { error: 'Method not allowed.' });
  try {
    if (!await adminUser(event)) return response(403, { error: 'Organizer access required.' });
    const token = String(parse(event).token || '');
    if (!/^[0-9a-f-]{36}$/i.test(token)) return response(400, { error: 'Scan or enter a valid ticket QR.' });
    const [result] = await rpc('check_in_ticket', { token });
    return response(200, result || { result: 'invalid' });
  } catch { return response(503, { error: 'Check-in could not be completed.' }); }
};
