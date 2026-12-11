// Listas para elegir materia y juzgado del Boletín Judicial de Jalisco.
const usuario = require('./_auth');
const jal = require('./_jalisco');

module.exports = async (req, res) => {
  const u = await usuario(req);
  if (!u || (u.user_metadata && u.user_metadata.rol === 'cliente')) return res.status(401).json({ error: 'Sin permiso' });
  try {
    const q = req.query || {};
    // Si una lista llega vacía, se devuelve un pedazo de la respuesta para poder revisarla
    const con = (k, xs) => res.status(200).json(xs.length ? { [k]: xs } : { [k]: xs, muestra: jal.ultima() });
    if (q.materia && q.partido) return con('juzgados', await jal.juzgados(q.partido, q.materia));
    if (q.materia) return con('partidos', await jal.partidos(q.materia));
    return con('materias', await jal.materias());
  } catch (e) {
    return res.status(502).json({ error: 'No se pudo consultar el boletín de Jalisco: ' + e.message });
  }
};
