# FirmaPro Legal

**Tu firma de abogados, completa.** El sistema operativo del abogado independiente.

Proyecto creado el 11 de diciembre de 2026 para el Legal AI Hackathon by Lawgic.

## El problema

Al abogado que trabaja solo no lo limita lo que sabe de derecho, sino la operación: cotizar, contratar, vigilar términos, informar al cliente, redactar lo cotidiano, llevar el control corporativo de sus empresas y cobrar. Ese trabajo no le genera honorarios. Muchos abogados ni siquiera firman contrato con su cliente. El software legal que existe está pensado para despachos que pagan licencias por usuario.

## La solución

Cada asunto sigue este flujo: **Consulta → Propuesta → Enviada → Aceptada → Contrato → Seguimiento → Concluido** (o "No aceptó").

1. **Nueva consulta.** El abogado pega o dicta la plática del cliente.
2. **Ficha del caso.** La IA ordena hechos, pretensión, vía probable, contraparte, urgencias y documentos a pedir. La lista de documentos se copia lista para WhatsApp.
3. **Propuesta económica.** Alcance por etapas, lo que no incluye, honorarios, forma de pago y vigencia. Se descarga en Word.
4. **Contrato de prestación de servicios.** Tiene el mismo alcance y las mismas exclusiones de la propuesta aceptada. Se descarga en Word.
5. **Seguimiento.** Término con una casilla "verificado" que solo marca el abogado, honorarios, pagos, saldo y bitácora.
6. **Me notificaron.** En el juzgado se toma foto del acuerdo con el celular, o se sube el PDF que llegó por correo (también se puede pegar o dictar el texto). La app explica qué se acordó y qué le toca al abogado. Funciona igual con el aviso de un servicio de monitoreo de boletines (como los que ya usa el abogado): propone un término (siempre sin verificar), y da el mensaje para el cliente.
7. **Comunicación con el cliente.** Informe al cliente, mensaje de cobro y correo, redactados por la IA y revisados por el abogado. La app no redacta escritos judiciales: esos son trabajo del abogado.
8. **Ficha del cliente y reporte quincenal.** Un cliente puede tener varios asuntos (civil, mercantil, corporativo…). Su ficha muestra todos sus asuntos y su estado de cuenta. Con un clic, la IA redacta el reporte quincenal de todos sus asuntos: movimientos del periodo, lo que sigue, próximos términos, la parte corporativa y el saldo. El reporte se descarga en Word. Cada 15 días la app avisa en Inicio a qué clientes toca mandárselo; con un clic se prepara, y al enviarlo por WhatsApp o correo se reinicia la cuenta. Cada reporte enviado queda guardado en la pestaña Reportes del libro azul, donde el cliente también lo consulta desde su portal.
9. **Libro azul corporativo.** Por cada empresa cliente lleva:
   - historial corporativo, asambleas, control de contratos con sus vencimientos y control de socios;
   - personalidad actualizada, redactada por la IA a partir del historial;
   - captura con IA: se sube el PDF o las fotos de un poder, un acta ordinaria o extraordinaria, una protocolización, una escritura o un contrato. La IA lo agrega donde corresponde (historial, asambleas, contratos o socios) y todo queda "por revisar".
10. **Portal del cliente.** El abogado da al cliente un usuario y una contraseña. El cliente consulta **solo** el libro azul de su empresa, sin poder modificarlo. Los renglones por revisar no se le muestran.
11. **Mensajes por WhatsApp y por correo.** La lista de documentos, la propuesta, el mensaje de "Me notificaron", los borradores y el reporte quincenal se envían al cliente con un clic: se abre el chat de WhatsApp del cliente, o Gmail (o la app de correo del abogado), con el mensaje listo. El abogado revisa y envía; la bitácora lo anota.
12. **Agenda con Google Calendar.** Términos, audiencias, citas, cobros y obligaciones corporativas en un solo lugar; cada uno pasa a Google Calendar con un clic.
13. **Pagos y rentabilidad.** Calendario de parcialidades por asunto, pagos vencidos en Inicio, recordatorio de pago por WhatsApp y rentabilidad real de cada asunto (horas, gastos, cobrado y ganancia por hora contra la tarifa objetivo).
14. **Calendario corporativo.** En el libro azul: asamblea ordinaria anual (art. 181 LGSM), beneficiario controlador, vencimiento de contratos y de poderes o licencias. El cliente también lo ve en su portal.
15. **Archivar o borrar clientes.** Archivar conserva al cliente con todos sus asuntos y libro azul, pero lo quita de listas, avisos, agenda y pagos; se restaura cuando se quiera. Borrar es definitivo y pide confirmación.
16. **Estado de cuenta, recibos y recordatorios por WhatsApp.** Sin IA, con cálculo exacto: el estado de cuenta del cliente (honorarios, pagado, saldo, próximos pagos y datos para transferir) se manda por WhatsApp o se descarga en Word; cada pago genera su recibo con folio y cantidad con letra (no es CFDI) y su confirmación por WhatsApp; y cada cita o audiencia tiene un botón para recordársela al cliente.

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
| **Vercel** | Publica la app y corre las funciones del servidor (`api/`) |
| **OpenRouter** | Acceso al modelo de IA (Claude) desde el servidor |
| Lectura de documentos | Las fotos se reducen en el navegador; la IA lee fotos y PDF directamente (OpenRouter) |
| JSZip | Genera los documentos Word (.docx) en el navegador |
| Dictado | Reconocimiento de voz del navegador (Chrome), en español de México |

Funciones del servidor:
- `api/ia.js`: llama a la IA con las reglas jurídicas fijas. Solo responde a un abogado con sesión iniciada.
- `api/acceso.js`: crea el usuario del cliente y lo liga a un solo libro azul.
- `api/config.js`: entrega a la página la dirección pública de Supabase.

La app fue construida con Claude Code a partir del documento de diseño del autor, que es abogado, no programador.

## Cómo se usa la IA

Cada petición lleva reglas fijas en español de México: no inventar hechos, montos, expedientes, artículos ni tesis, marcar con `[VERIFICAR]` todo fundamento o plazo, y dejar la decisión al abogado. Las respuestas se piden en JSON estructurado y la app las convierte en documentos editables.

## Instalación

Ver [GUIA.md](GUIA.md). Todos los datos de ejemplo son ficticios.
