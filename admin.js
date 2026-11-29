let supabaseUrl = '';
let supabaseAnonKey = '';
let accessToken = '';
const $ = selector => document.querySelector(selector);
function showError(message) { $('#pageError').textContent = message; }
async function api(path, options = {}) {
  const response = await fetch(`/api/${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
async function loadDashboard() {
  const { bookings } = await api('admin-bookings');
  const paid = bookings.filter(row => row.status === 'paid' && !row.test_mode);
  $('#paidCount').textContent = paid.length;
  $('#guestCount').textContent = paid.reduce((n, row) => n + row.guest_count, 0);
  $('#checkedCount').textContent = paid.filter(row => row.checked_in_at).length;
  $('#pendingCount').textContent = bookings.filter(row => row.status === 'pending' && !row.test_mode).length;
  const names = { general: 'General', vip: 'VIP', vvip: 'VVIP' };
  $('#bookingRows').innerHTML = bookings.map(row => `<tr><td>${row.test_mode ? '<b class="bad">TEST</b> · ' : ''}${escapeHtml(row.name)}<br><small>${escapeHtml(row.email)}</small></td><td>${names[row.pass_type_id] || escapeHtml(row.pass_type_id)}</td><td>${row.guest_count} guest${row.guest_count === 1 ? '' : 's'}</td><td>₹${(row.amount_paise / 100).toLocaleString('en-IN')}</td><td>${row.status}</td><td>${row.checked_in_at ? 'Admitted' : '—'}</td></tr>`).join('');
  $('#loginPanel').hidden = true; $('#dashboard').hidden = false; $('#signOut').hidden = false;
  startScanner();
}
function escapeHtml(value) { const div = document.createElement('div'); div.textContent = value ?? ''; return div.innerHTML; }
function startScanner() {
  if (!window.Html5Qrcode || window.scenoraScanner) return;
  const scanner = new Html5Qrcode('reader'); window.scenoraScanner = scanner;
  scanner.start({ facingMode: 'environment' }, { fps: 8, qrbox: { width: 240, height: 240 } }, decoded => {
    const token = decoded.match(/[0-9a-f]{8}-[0-9a-f-]{27}/i)?.[0];
    if (token) { $('#scanForm').elements.token.value = token; $('#scanForm').requestSubmit(); }
  }).catch(() => { $('#message').textContent = 'Camera unavailable. Paste the ticket token to check in.'; });
}
$('#loginForm').addEventListener('submit', async event => {
  event.preventDefault(); showError('');
  if (!supabaseUrl || !supabaseAnonKey) {
    try { const config = await api('public-config'); supabaseUrl = config.url; supabaseAnonKey = config.anonKey; }
    catch (error) { return showError(error.message); }
  }
  const form = new FormData(event.currentTarget);
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
    const data = await response.json(); if (!response.ok) throw new Error(data.msg || data.message || 'Sign in failed.');
    accessToken = data.access_token; await loadDashboard();
  } catch (error) { showError(error.message); }
});
$('#scanForm').addEventListener('submit', async event => {
  event.preventDefault(); const token = event.currentTarget.elements.token.value.trim();
  try {
    const result = await api('check-in', { method: 'POST', body: JSON.stringify({ token }) });
    const copy = { checked_in: `Admitted: ${result.guest_name} · ${result.guest_count} guest(s) · ${result.pass_name}`, already_used: 'This ticket has already been checked in.', unpaid: 'Payment is not confirmed for this ticket.', invalid: 'Ticket not found.', test_ticket: 'Test ticket only. It is not valid for event entry.' };
    $('#message').textContent = copy[result.result] || 'Ticket status could not be confirmed.';
    $('#message').className = result.result === 'checked_in' ? 'ok' : 'bad';
    if (result.result === 'checked_in') await loadDashboard();
  } catch (error) { $('#message').textContent = error.message; $('#message').className = 'bad'; }
});
$('#signOut').addEventListener('click', async () => { if (window.scenoraScanner) await window.scenoraScanner.stop().catch(() => {}); accessToken = ''; $('#dashboard').hidden = true; $('#loginPanel').hidden = false; $('#signOut').hidden = true; });
