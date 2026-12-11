# FirmaPro Legal

**Tu firma de abogados, completa.** El sistema operativo del abogado independiente.

Proyecto creado el 11 de diciembre de 2026 para el Legal AI Hackathon by Lawgic.

## El problema

Al abogado que trabaja solo no lo limita lo que sabe de derecho, sino la operación: cotizar, contratar, vigilar términos y boletines, informar al cliente, redactar lo cotidiano, llevar el control corporativo de sus empresas y cobrar. Ese trabajo no le genera honorarios. Muchos abogados ni siquiera firman contrato con su cliente. El software legal que existe está pensado para despachos que pagan licencias por usuario.

## La solución

Cada asunto sigue este flujo: **Consulta → Propuesta → Enviada → Aceptada → Contrato → Seguimiento → Concluido** (o "No aceptó").

1. **Nueva consulta.** El abogado pega o dicta la plática del cliente.
2. **Ficha del caso.** La IA ordena hechos, pretensión, vía probable, contraparte, urgencias y documentos a pedir. La lista de documentos se copia lista para WhatsApp.
3. **Propuesta económica.** Alcance por etapas, lo que no incluye, honorarios, forma de pago y vigencia. Se descarga en Word.
4. **Contrato de prestación de servicios.** Tiene el mismo alcance y las mismas exclusiones de la propuesta aceptada. Se descarga en Word.
5. **Seguimiento.** Término con una casilla "verificado" que solo marca el abogado, honorarios, pagos, saldo y bitácora.
6. **Boletín judicial.** Cada mañana después de las 10:00 la app revisa el boletín y le avisa al abogado si aparece su expediente o sus partes. Con **Jalisco** se conecta directo a la consulta pública del Poder Judicial: el abogado elige materia y juzgado. Con otros estados basta el enlace de una página pública del boletín. Siguientes estados: Ciudad de México y el SISE federal. Nuevo León pide captcha, así que ahí el abogado sube la captura en "Me notificaron".
7. **Me notificaron.** En el juzgado se toma foto del acuerdo con el celular, o se sube el PDF que llegó por correo (también se puede pegar o dictar el texto). La app explica qué se acordó y qué le toca al abogado, propone un término (siempre sin verificar), y da el mensaje para el cliente y el borrador del escrito.
8. **Borradores.** Informe al cliente, escrito de trámite, mensaje de cobro y correo.
9. **Ficha del cliente y reporte quincenal.** Un cliente puede tener varios asuntos (civil, mercantil, corporativo…). Su ficha muestra todos sus asuntos y su estado de cuenta. Con un clic, la IA redacta el reporte quincenal de todos sus asuntos: movimientos del periodo, lo que sigue, próximos términos, la parte corporativa y el saldo. El reporte se descarga en Word.
10. **Libro azul corporativo.** Por cada empresa cliente lleva:
   - historial corporativo, asambleas, control de contratos con sus vencimientos y control de socios;
   - personalidad actualizada, redactada por la IA a partir del historial;
   - captura con IA: se sube el PDF o las fotos de un poder, un acta ordinaria o extraordinaria, una protocolización, una escritura o un contrato. La IA lo agrega donde corresponde (historial, asambleas, contratos o socios) y todo queda "por revisar".
11. **Portal del cliente.** El abogado da al cliente un usuario y una contraseña. El cliente consulta **solo** el libro azul de su empresa, sin poder modificarlo. Los renglones por revisar no se le muestran.

## Reglas de confianza

- **La IA propone y el abogado decide.** El término siempre sale "sin verificar".
- **No se inventan datos.** Lo que falta va entre corchetes: `[MONTO]`, `[EXPEDIENTE]`.
- **Todo fundamento legal lleva `[VERIFICAR]`.**
- **Cada cliente ve solo lo suyo.** La base de datos lo impone con seguridad a nivel de renglón (RLS), no la página.
- **Las llaves de la IA y de administración viven solo en el servidor.**
- **Nada se borra sin confirmar.**

## Cómo se construyó

| Pieza | Para qué |
|---|---|
| `index.html` | La app completa (HTML, CSS y JavaScript, sin compilación) |
| **Supabase** | Base de datos Postgres, usuarios con contraseña y permisos por renglón (`supabase.sql`) |
| **Vercel** | Publica la app y corre las funciones del servidor (`api/`), más la revisión diaria del boletín (`vercel.json`) |
| **OpenRouter** | Acceso al modelo de IA (Claude) desde el servidor |
| Lectura de documentos | Las fotos se reducen en el navegador; la IA lee fotos y PDF directamente (OpenRouter) |
| JSZip | Genera los documentos Word (.docx) en el navegador |
| Dictado | Reconocimiento de voz del navegador (Chrome), en español de México |

Funciones del servidor:
- `api/ia.js`: llama a la IA con las reglas jurídicas fijas. Solo responde a un abogado con sesión iniciada.
- `api/acceso.js`: crea el usuario del cliente y lo liga a un solo libro azul.
- `api/vigilar.js`: revisa los boletines (de forma automática o con el botón "Revisar boletín ahora").
- `api/_jalisco.js` y `api/jalisco.js`: consulta pública del Boletín Judicial de Jalisco (materias, juzgados y lo publicado cada día).
- `api/config.js`: entrega a la página la dirección pública de Supabase.

La app fue construida con Claude Code a partir del documento de diseño del autor, que es abogado, no programador.

## Cómo se usa la IA

Cada petición lleva reglas fijas en español de México: no inventar hechos, montos, expedientes, artículos ni tesis, marcar con `[VERIFICAR]` todo fundamento o plazo, y dejar la decisión al abogado. Las respuestas se piden en JSON estructurado y la app las convierte en documentos editables.

## Instalación

Ver [GUIA.md](GUIA.md). Todos los datos de ejemplo son ficticios.
