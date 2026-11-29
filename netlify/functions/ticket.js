const { response, db } = require('./_shared');
exports.handler = async event => {
  const token = event.queryStringParameters?.token;
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) return response(400, { error: 'Ticket link is invalid.' });
  try {
    const rows = await db(`rpc/get_ticket`, { method: 'POST', body: JSON.stringify({ token }) });
    return rows?.length ? response(200, { ticket: rows[0] }) : response(404, { error: 'Ticket not found.' });
  } catch { return response(404, { error: 'Ticket not found.' }); }
};
