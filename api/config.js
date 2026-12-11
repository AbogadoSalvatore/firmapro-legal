// Entrega a la página la dirección de Supabase y su llave pública (anon).
// La llave anon es pública por diseño: los permisos los cuida la base de datos (RLS).
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    url: process.env.SUPABASE_URL || '',
    anon: process.env.SUPABASE_ANON_KEY || ''
  });
};
