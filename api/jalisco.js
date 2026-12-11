// Listas para elegir materia y juzgado del Boletín Judicial de Jalisco.
const usuario = require('./_auth');
const jal = require('./_jalisco');

module.exports = async (req, res) => {
  const u = await usuario(req);
  if (!u || (u.user_metadata && u.user_metadata.rol === 'cliente')) return res.status(401).json({ error: 'Sin permiso' });
  try {
    const q = req.query || {};
    if (q.materia && q.partido) return res.status(200).json({ juzgados: await jal.juzgados(q.partido, q.materia) });
    if (q.materia) return res.status(200).json({ partidos: await jal.partidos(q.materia) });
    return res.status(200).json({ materias: await jal.materias() });
  } catch (e) {
    return res.status(502).json({ error: 'No se pudo consultar el boletín de Jalisco: ' + e.message });
  }
};
