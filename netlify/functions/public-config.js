const { response } = require('./_shared');
exports.handler = async () => {
  const url = process.env.SUPABASE_URL || '';
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (!url || !publishableKey) return response(503, { error: 'Admin sign-in is not configured.' });
  return response(200, { url, anonKey: publishableKey });
};
