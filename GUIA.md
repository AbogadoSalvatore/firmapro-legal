# Guía para publicar FirmaPro Legal

Todo se hace desde el navegador. Toma unos 20 minutos.
Las contraseñas y llaves las copias y pegas tú: nunca las escribas en el chat.

## Paso 1. Supabase: crear la base de datos

1. Entra a **supabase.com** y abre tu proyecto `firmapro`.
2. En el menú izquierdo, abre **SQL Editor** y oprime **New query**.
3. Abre el archivo `supabase.sql`, copia **todo** su contenido, pégalo y oprime **Run**. Debe decir *Success*.
4. Crea tu usuario de abogado:
   - Entra a **Authentication → Users → Add user → Create new user**.
   - Escribe tu correo y una contraseña.
   - Marca **Auto Confirm User** y oprime **Create user**.
5. Copia las llaves:
   - Entra a **Project Settings** (el engrane) **→ API Keys**.
   - Abre la pestaña **Legacy API Keys** (o "API keys (legacy)").
   - Ten a la mano tres datos:
     - **Project URL**: está en **Project Settings → Data API**. Se ve como `https://xxxx.supabase.co`.
     - **anon public**: una llave larga que empieza con `eyJ…`.
     - **service_role secret**: oprime *Reveal*. Esta llave es **secreta**.

## Paso 2. OpenRouter: la llave de la IA

1. Entra a **openrouter.ai** y revisa en **Credits** que tengas saldo.
2. Entra a **Keys → Create Key**, ponle de nombre `firmapro` y copia la llave (empieza con `sk-or-…`).

## Paso 3. GitHub: subir el código

1. Entra a **github.com**, oprime **+** (arriba a la derecha) y luego **New repository**.
2. Llénalo así:
   - **Repository name:** `firmapro-legal`.
   - Marca **Public**.
   - Oprime **Create repository**.
3. En la página siguiente oprime el enlace **uploading an existing file**.
4. Abre en Finder la carpeta `firmapro-legal` y **arrastra todo su contenido** a la página: la carpeta `api` y todos los archivos.
5. Abajo oprime **Commit changes**.
6. Revisa que en el repositorio se vea la carpeta `api` con 5 archivos.

## Paso 4. Vercel: publicar la app

1. Entra a **vercel.com** y oprime **Add New… → Project**.
2. Junto a `firmapro-legal` oprime **Import**.
3. Abre **Environment Variables** y agrega estas 6, una por una (Name y Value):

| Name | Value |
|---|---|
| `SUPABASE_URL` | el Project URL de Supabase |
| `SUPABASE_ANON_KEY` | la llave anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | la llave service_role (secreta) |
| `OPENROUTER_API_KEY` | la llave `sk-or-…` |
| `OPENROUTER_MODEL` | `anthropic/claude-sonnet-4.5` |
| `CRON_SECRET` | cualquier frase larga inventada, por ejemplo `boletin-diario-2026-firmapro` |

4. Oprime **Deploy** y espera a que salga la pantalla de felicitación.
5. Oprime **Continue to Dashboard** y luego **Visit**. Esa es la dirección de tu app.

## Paso 5. Probar

1. Entra con el correo y la contraseña que creaste en Supabase.
2. Oprime **Cargar ejemplo ficticio**.
3. Abre **Nueva consulta**, oprime **Usar plática de ejemplo** y luego **Generar ficha y propuesta**.
4. En el asunto "Juicio de arrendamiento", abre la pestaña **Seguimiento** y oprime **Revisar boletín ahora**. Debe decir que el asunto aparece.
5. Abre el **Libro azul** de Comercializadora del Bajío y entra a **Acceso del cliente**. Dale acceso a un correo tuyo distinto, con una contraseña de prueba.
6. En la lista de clientes, oprime el nombre **María Fernanda Ruiz Ortega** y luego **Generar reporte**: sale el reporte quincenal de sus dos asuntos.
7. Abre la app en una ventana de incógnito y entra con ese correo. Debes ver solo el libro azul.

## Si algo falla

- **"Falta conectar la base de datos"**: revisa `SUPABASE_URL` y `SUPABASE_ANON_KEY` en Vercel. Luego ve a **Deployments → ⋯ → Redeploy**.
- **Error de OpenRouter**: revisa tu saldo y el nombre del modelo en openrouter.ai/models.
- **Un PDF no sube**: el límite es 3 MB por PDF. Sube solo las páginas clave o toma fotos.
- **La revisión del boletín no encuentra nada**: algunos boletines son PDF o requieren un buscador, y esos todavía no se pueden leer.
