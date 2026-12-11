// Da acceso a un cliente a UN libro azul: crea su usuario (correo y contraseña) y lo liga al libro.
// Usa la llave secreta (service_role), que vive solo en Vercel.
const usuario = require('./_auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const u = await usuario(req);
  if (!u || (u.user_metadata && u.user_metadata.rol === 'cliente')) return res.status(401).json({ error: 'Sin permiso' });

  const { libro_id, email, password } = req.body || {};
  const correo = String(email || '').trim().toLowerCase();
  if (!libro_id || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return res.status(400).json({ error: 'Correo no válido' });
  if (String(password || '').length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });

  const URL = process.env.SUPABASE_URL, ANON = process.env.SUPABASE_ANON_KEY, SK = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SK) return res.status(500).json({ error: 'Falta SUPABASE_SERVICE_ROLE_KEY en Vercel' });

  // 1. El libro tiene que ser de este abogado
  const l = await fetch(`${URL}/rest/v1/libros?select=id&id=eq.${encodeURIComponent(libro_id)}&owner=eq.${u.id}`, {
    headers: { apikey: ANON, Authorization: 'Bearer ' + u.token }
  });
  const libros = await l.json();
  if (!Array.isArray(libros) || !libros.length) return res.status(403).json({ error: 'Ese libro azul no es tuyo' });

  // 2. Crear el usuario del cliente (si ya existe, se conserva su contraseña)
  const c = await fetch(`${URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: Object.assign({ apikey: SK, 'Content-Type': 'application/json' }, SK.startsWith('eyJ') ? { Authorization: 'Bearer ' + SK } : {}),
    body: JSON.stringify({ email: correo, password, email_confirm: true, user_metadata: { rol: 'cliente' } })
  });
  let existente = false;
  if (!c.ok) {
    const j = await c.json().catch(() => ({}));
    const msg = String(j.msg || j.message || j.error_description || j.error || '');
    if (/already|registered|exists/i.test(msg)) existente = true;
    else return res.status(400).json({ error: 'No se pudo crear el usuario: ' + (msg || c.status) });
  }

  // 3. Ligar el correo al libro azul
  const a = await fetch(`${URL}/rest/v1/accesos`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json', Prefer: 'return=minimal,resolution=ignore-duplicates' },
    body: JSON.stringify({ libro_id, email: correo })
  });
  if (!a.ok) return res.status(400).json({ error: 'No se pudo dar el acceso (' + a.status + ')' });
  res.status(200).json({ ok: true, existente });
};
