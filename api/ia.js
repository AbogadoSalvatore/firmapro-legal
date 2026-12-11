// Llama a la IA por OpenRouter. La llave vive solo en el servidor (Vercel), nunca en la página.
const usuario = require('./_auth');

const REGLAS = `Eres el asociado junior de un abogado mexicano que trabaja solo. Escribe en español de México, con lenguaje jurídico claro y formato forense mexicano.
REGLAS OBLIGATORIAS:
1. Nunca inventes hechos, montos, nombres, fechas, números de expediente, artículos, jurisprudencias ni tesis.
2. Lo que falte va entre corchetes, por ejemplo [MONTO], [EXPEDIENTE], [FECHA], [DOMICILIO DEL CLIENTE].
3. Todo fundamento legal, artículo, plazo legal o cómputo de término lleva la marca [VERIFICAR].
4. Tú propones; el abogado decide. No afirmes como cierto lo que debe verificar.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const u = await usuario(req);
  if (!u) return res.status(401).json({ error: 'Tu sesión terminó. Vuelve a entrar.' });
  if (u.user_metadata && u.user_metadata.rol === 'cliente') return res.status(403).json({ error: 'Sin permiso' });

  const prompt = String((req.body && req.body.prompt) || '');
  if (!prompt || prompt.length > 80000) return res.status(400).json({ error: 'Texto vacío o demasiado largo' });
  if (!process.env.OPENROUTER_API_KEY) return res.status(500).json({ error: 'Falta OPENROUTER_API_KEY en Vercel' });

  // Fotos (JPG/PNG) y PDF que el abogado sube: acuerdos, actas, poderes, escrituras
  const archivos = Array.isArray(req.body && req.body.archivos) ? req.body.archivos.slice(0, 8) : [];
  const contenido = [{ type: 'text', text: prompt }];
  for (const [i, a] of archivos.entries()) {
    const datos = String(a && a.datos || '');
    if (/^data:image\/(jpeg|png|webp|gif);base64,/.test(datos)) contenido.push({ type: 'image_url', image_url: { url: datos } });
    else if (/^data:application\/pdf;base64,/.test(datos)) contenido.push({ type: 'file', file: { filename: 'documento-' + (i + 1) + '.pdf', file_data: datos } });
  }

  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY,
        'Content-Type': 'application/json',
        'X-Title': 'FirmaPro Legal'
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'anthropic/claude-sonnet-4.5',
        messages: [{ role: 'system', content: REGLAS }, { role: 'user', content: contenido.length > 1 ? contenido : prompt }],
        max_tokens: 6000,
        temperature: 0.3
      })
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'OpenRouter: ' + ((j.error && j.error.message) || r.status) });
    res.status(200).json({ text: (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '' });
  } catch (e) {
    res.status(500).json({ error: 'No se pudo llamar a la IA: ' + e.message });
  }
};
