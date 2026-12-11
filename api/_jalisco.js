// Consulta pública del Boletín Judicial del Poder Judicial de Jalisco
// (la misma que usa https://ciudadano.cjj.gob.mx/boletin_judicial/consultar, sin iniciar sesión).
const BASE = 'https://nilo.cjj.gob.mx/api/v1';
const PUBLICO = Buffer.from('alpha1').toString('base64'); // la página pública usa este valor fijo

let ultima = '';
async function pedir(ruta) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(BASE + ruta, {
      signal: ctl.signal,
      headers: { Authorization: PUBLICO, Origin: 'https://ciudadano.cjj.gob.mx', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (FirmaPro Legal; revision de boletin)' }
    });
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('El boletín de Jalisco no respondió (' + r.status + ')');
    ultima = JSON.stringify(j).slice(0, 600);
    return j;
  } finally { clearTimeout(t); }
}

// Lista plana [{value,label}] aunque venga agrupada
const valor = x => x && (x.value ?? x.id ?? x.court_id ?? x.judicial_party_id ?? null);
const nombre = x => x && String(x.label ?? x.name ?? x.nombre ?? x.description ?? valor(x));
const aplanar = xs => (Array.isArray(xs) ? xs : []).flatMap(x =>
  Array.isArray(x && x.options) ? aplanar(x.options).map(o => ({ value: o.value, label: (x.label ? x.label + ' · ' : '') + o.label }))
  : (valor(x) != null ? [{ value: valor(x), label: nombre(x) }] : []));
// Toma la lista venga como venga: data.options, data.courts, data.judicial_parties… o la primera lista que encuentre
const lista = (j, ...llaves) => {
  const d = (j && (j.data || j.response)) || j || {};
  if (Array.isArray(d)) return d;
  for (const k of llaves) if (Array.isArray(d[k])) return d[k];
  for (const v of Object.values(d)) if (Array.isArray(v)) return v;
  for (const v of Object.values(d)) if (v && typeof v === 'object') for (const w of Object.values(v)) if (Array.isArray(w)) return w;
  return [];
};

const materias = async () => aplanar(lista(await pedir('/matters/get_all_matters'), 'matters'));
// Materia -> partidos judiciales -> juzgados (igual que la página del Poder Judicial)
const partidos = async materia => aplanar(lista(await pedir('/courts_matters/courts_parties/' + encodeURIComponent(materia)), 'options', 'judicial_parties', 'parties'));
const juzgados = async (partido, materia) => aplanar(lista(await pedir('/courts/get_list/' + encodeURIComponent(partido) + '/' + encodeURIComponent(materia)), 'courts', 'options'))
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

module.exports = { materias, partidos, juzgados, publicado, ultima: () => ultima };
