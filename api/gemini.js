export default async function handler(req, res) {
  // Hanya izinkan metode POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY belum diatur di Environment Variables Vercel.'
    });
  }

  try {
    const { systemInstruction, contents } = req.body || {};

    // Daftar model dengan fallback otomatis jika model utama sedang sibuk (HTTP 503)
    const models = [
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.0-flash'
    ];

    let lastStatus = 500;
    let lastData = { error: 'Gagal menghubungi semua model Gemini.' };

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction, contents })
      });

      const data = await response.json();
      if (response.ok) {
        return res.status(200).json(data);
      }

      lastStatus = response.status;
      lastData = data;

      // Jika bukan 503 (high demand) atau 429 (rate limit), langsung hentikan
      if (response.status !== 503 && response.status !== 429) {
        break;
      }
    }

    return res.status(lastStatus).json(lastData);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}
