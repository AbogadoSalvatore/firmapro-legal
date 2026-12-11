// Revisa los boletines judiciales y anota un aviso cuando aparece un asunto.
// Corre solo todos los días a las 10:00 a.m. de Guadalajara (Vercel Cron) o con el botón "Revisar boletín ahora".
const usuario = require('./_auth');
const jal = require('./_jalisco');

const quitarHTML = h => String(h)
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<br\s*\/?>|<\/(p|div|tr|li|td)>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
  .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)))
  .replace(/&[a-z]+;/gi, ' ')
  .replace(/\s+/g, ' ');
// Quita acentos y mayúsculas sin cambiar la longitud del texto (para poder recortar el fragmento original)
const plano = s => s.split('').map(c => c.normalize('NFD').charAt(0).toLowerCase()).join('');

module.exports = async (req, res) => {
  const URL = process.env.SUPABASE_URL, SK = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SK) return res.status(500).json({ error: 'Falta SUPABASE_SERVICE_ROLE_KEY en Vercel' });
  // Las llaves nuevas (sb_secret_) van solo en apikey; las viejas (eyJ...) también en Authorization.
  const H = Object.assign({ apikey: SK, 'Content-Type': 'application/json' }, String(SK).startsWith('eyJ') ? { Authorization: 'Bearer ' + SK } : {});

  // Lo llama Vercel Cron (con CRON_SECRET) o el abogado con su sesión (solo revisa sus asuntos)
  let filtro = '';
  const esCron = process.env.CRON_SECRET && req.headers.authorization === 'Bearer ' + process.env.CRON_SECRET;
  if (!esCron) {
    const u = await usuario(req);
    if (!u || (u.user_metadata && u.user_metadata.rol === 'cliente')) return res.status(401).json({ error: 'Sin permiso' });
    filtro = '&owner=eq.' + u.id;
    if (req.query && req.query.asunto) filtro += '&id=eq.' + encodeURIComponent(req.query.asunto);
  }

  const r = await fetch(`${URL}/rest/v1/asuntos?select=id,owner,datos${filtro}`, { headers: H });
  const todos = await r.json();
  if (!Array.isArray(todos)) return res.status(500).json({ error: 'No se pudieron leer los asuntos' });
  const esJal = s => s.fuente === 'jalisco' && s.jalJuzgado && s.jalMateria;
  const asuntos = todos.filter(a => a.datos && a.datos.etapa === 'seguimiento' && a.datos.seg &&
    (esJal(a.datos.seg) || /^https?:\/\//i.test(a.datos.seg.boletin || '')));
  // Fecha de hoy en México
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
  const fuente = s => esJal(s) ? `jalisco:${s.jalJuzgado}:${s.jalMateria}` : s.boletin.trim();

  // Cada boletín se descarga una sola vez
  const paginas = {};
  for (const url of [...new Set(asuntos.map(a => fuente(a.datos.seg)))]) {
    if (url.startsWith('jalisco:')) {
      const [, juz, mat] = url.split(':');
      try {
        const txt = await jal.publicado(juz, mat, hoy);
        paginas[url] = txt ? { txt, pl: plano(txt) } : { error: 'Hoy no hay publicaciones de ese juzgado' };
      } catch (e) { paginas[url] = { error: 'No se pudo consultar el boletín de Jalisco' }; }
      continue;
    }
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      const p = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (FirmaPro Legal; revision de boletin)' } });
      clearTimeout(t);
      const tipo = p.headers.get('content-type') || '';
      if (!p.ok) paginas[url] = { error: 'El boletín respondió ' + p.status };
      else if (/pdf/i.test(tipo)) paginas[url] = { error: 'El boletín es PDF; por ahora solo se leen páginas de texto' };
      else { const txt = quitarHTML(await p.text()); paginas[url] = { txt, pl: plano(txt) }; }
    } catch (e) { paginas[url] = { error: 'No se pudo abrir el boletín' }; }
  }

  const detalle = [];
  let encontrados = 0;
  for (const a of asuntos) {
    const s = a.datos.seg, url = fuente(s), pg = paginas[url];
    const titulo = a.datos.titulo || a.id;
    if (pg.error) { detalle.push({ asunto: a.id, titulo, estado: pg.error }); continue; }
    const terminos = [s.expediente, ...String(s.buscar || '').split(/[,;\n]/)]
      .map(x => String(x || '').trim()).filter(x => x.length >= 4 && !/^\[.*\]$/.test(x));
    if (!terminos.length) { detalle.push({ asunto: a.id, titulo, estado: 'Falta el expediente o el texto a buscar' }); continue; }
    let hallado = null;
    for (const t of terminos) {
      const i = pg.pl.indexOf(plano(t));
      if (i >= 0) { hallado = { t, frag: pg.txt.slice(Math.max(0, i - 220), i + t.length + 280).trim() }; break; }
    }
    if (!hallado) { detalle.push({ asunto: a.id, titulo, estado: 'No aparece hoy' }); continue; }
    encontrados++;
    await fetch(`${URL}/rest/v1/avisos?on_conflict=asunto_id,dia`, {
      method: 'POST',
      headers: { ...H, Prefer: 'return=minimal,resolution=ignore-duplicates' },
      body: JSON.stringify({ owner: a.owner, asunto_id: a.id, url: url.startsWith('jalisco:') ? 'https://ciudadano.cjj.gob.mx/boletin_judicial/consultar' : url, fragmento: '…' + hallado.frag + '…' })
    });
    detalle.push({ asunto: a.id, titulo, estado: 'Aparece: «' + hallado.t + '»' });
  }
  res.status(200).json({ revisados: asuntos.length, encontrados, detalle });
};
