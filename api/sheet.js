const { JWT } = require('google-auth-library');

module.exports = async function handler(req, res) {
  const { GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } = process.env;

  const missing = [];
  if (!GOOGLE_SHEET_ID) missing.push('GOOGLE_SHEET_ID');
  if (!GOOGLE_SERVICE_ACCOUNT_EMAIL) missing.push('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  if (!GOOGLE_PRIVATE_KEY) missing.push('GOOGLE_PRIVATE_KEY');

  if (missing.length > 0) {
    res.status(500).json({ error: 'Missing required environment variables.', missing });
    return;
  }

  try {
    const client = new JWT({
      email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const range = encodeURIComponent('projects');
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${GOOGLE_SHEET_ID}/values/${range}`;

    const response = await client.request({ url });
    const rows = response.data.values || [];

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json({ rows });
  } catch (err) {
    res.status(500).json({
      error: 'Failed to read sheet data.',
      detail: (err.response && err.response.data && err.response.data.error) || err.message,
    });
  }
};
