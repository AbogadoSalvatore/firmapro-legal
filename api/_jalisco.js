// Consulta pública del Boletín Judicial del Poder Judicial de Jalisco
// (la misma que usa https://ciudadano.cjj.gob.mx/boletin_judicial/consultar, sin iniciar sesión).
const BASE = 'https://nilo.cjj.gob.mx/api/v1';
const PUBLICO = Buffer.from('alpha1').toString('base64'); // la página pública usa este valor fijo

async function pedir(ruta) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(BASE + ruta, {
      signal: ctl.signal,
      headers: { Authorization: PUBLICO, Origin: 'https://ciudadano.cjj.gob.mx', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (FirmaPro Legal; revision de boletin)' }
    });
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('El boletín de Jalisco no respondió (' + r.status + ')');
    return j;
  } finally { clearTimeout(t); }
}

// Lista plana [{value,label}] aunque venga agrupada
const aplanar = xs => (Array.isArray(xs) ? xs : []).flatMap(x =>
  Array.isArray(x && x.options) ? aplanar(x.options).map(o => ({ value: o.value, label: (x.label ? x.label + ' · ' : '') + o.label }))
  : (x && x.value != null ? [{ value: x.value, label: String(x.label || x.value) }] : []));

const materias = async () => aplanar(((await pedir('/matters/get_all_matters')).data || {}).matters);
// Materia -> partidos judiciales -> juzgados (igual que la página del Poder Judicial)
const partidos = async materia => aplanar(((await pedir('/courts_matters/courts_parties/' + encodeURIComponent(materia))).data || {}).options);
const juzgados = async (partido, materia) => aplanar(((await pedir('/courts/get_list/' + encodeURIComponent(partido) + '/' + encodeURIComponent(materia))).data || {}).courts)
  .filter(x => x.value != null);

// Lo publicado un día en un juzgado. fecha = 'AAAA-MM-DD'
async function publicado(juzgado, materia, fecha) {
  const [y, m, d] = fecha.split('-').map(Number);
  const j = await pedir(`/electronic_expedients/by_date/${encodeURIComponent(juzgado)}/${y}/${m}/${d}/${encodeURIComponent(materia)}`);
  const lista = (j.data && j.data.Expedients) || [];
  // Un renglón de texto por expediente publicado
  return lista.map(e => [e.expedient, e.actor, e.defendant && e.defendant !== 'N/A' ? 'vs. ' + e.defendant : '', e.judgement_type, e.via]
    .filter(Boolean).join(' · ')).join(' | ');
}

module.exports = { materias, partidos, juzgados, publicado };
