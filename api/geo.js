/**
 * API de geolocalização por IP - 5diautil.com.br
 * Retorna cidade/UF que a Vercel detecta pelo IP da requisição, para o site
 * sugerir a inclusão dos feriados locais. Nada é armazenado nem repassado.
 */

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const country = req.headers['x-vercel-ip-country'] || null;
  const region = req.headers['x-vercel-ip-country-region'] || null;
  const rawCity = req.headers['x-vercel-ip-city'];
  let city = null;
  if (typeof rawCity === 'string' && rawCity) {
    try {
      city = decodeURIComponent(rawCity);
    } catch {
      city = rawCity;
    }
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({ country, region, city });
}
