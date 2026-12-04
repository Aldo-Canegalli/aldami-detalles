# Aldami Detalles — Catálogo Web, WhatsApp, Panel Admin & Base Local Docker / Supabase

Tienda web minimalista en tonos blanco, dorado (`#C38E39`, `#C9A227`, `#B78532`–`#E5AE59`) y carbón (`#222222`), basada en el emblema oficial de **Aldami Detalles**.

## Funcionalidades principales
- **Sin carrito — Venta directa por WhatsApp**: Cada producto incluye botón **Comprar** (y en su modal de detalle **Comprar** y **Pedir más información**) que abre WhatsApp con un mensaje prellenado con el producto, categoría, precio en **Soles (`S/`)**, lazo y dedicatoria.
- **Categorías enfocadas**: Solo **Peluches** y **Llaveros** (además de `Todos` en el filtro del catálogo).
- **Panel de Administración (`/admin`)**: Acceso con usuario y contraseña para los dueños con CRUD completo (crear, editar, eliminar, ocultar/mostrar, subir fotos o usar galería/URL), configuración del número de WhatsApp y descarga de SQL listo para Supabase.
- **Base de datos local en Docker lista para Supabase**: PostgreSQL 16 + API Express en contenedores Docker usando exactamente las mismas tablas y columnas que Supabase (`supabase/schema.sql` y `supabase/seed.sql`).

---

## 1. Requisitos previos
- **Node.js 20+**
- **Docker Desktop** (para la base de datos PostgreSQL local y el servidor API)

---

## 2. Levantar el proyecto en local (Docker + Frontend React)

### Paso A: Levantar la base de datos local y API con Docker
```bash
docker compose up -d --build
```
Esto inicia:
- `aldami-db`: PostgreSQL 16 en `localhost:5432` inicializado con `supabase/schema.sql` y `supabase/seed.sql`.
- `aldami-api`: API REST en `http://localhost:4000` (con subida de imágenes en `server/uploads`).

### Paso B: Iniciar el Frontend React en local
```bash
npm install
npm run dev
```
> En PowerShell de Windows, si `npm` está bloqueado por política de ejecución, usa `npm.cmd install` y `npm.cmd run dev`.

Abre en tu navegador:
- **Tienda**: `http://localhost:5173`
- **Panel Admin**: `http://localhost:5173/admin`

### Credenciales iniciales del Panel Admin
- **Usuario**: `admin` (o `admin@aldamidetalles.pe`)
- **Contraseña**: `Aldami2026!`
> Puedes cambiar esta contraseña dentro del panel en la pestaña **WhatsApp, Seguridad & Supabase**.

---

## 3. Configurar el número de WhatsApp de la empresa
1. Ingresa a `http://localhost:5173/admin`.
2. Ve a la pestaña **WhatsApp, Seguridad & Supabase**.
3. Coloca tu número con código de país (para Perú: `51` seguido de tus 9 dígitos, ej. `51987654321`) y guarda los cambios.

---

## 4. Cómo migrar de Docker local a Supabase cuando tengas tu cuenta
1. Crea un proyecto nuevo en [Supabase](https://supabase.com/).
2. En el **SQL Editor** de Supabase, ejecuta en este orden:
   - `supabase/schema.sql`
   - `supabase/supabase-rls.sql`
3. Exporta tus datos actuales de Docker de cualquiera de estas dos formas:
   - **Desde el Panel Admin**: en la pestaña *WhatsApp, Seguridad & Supabase*, haz clic en **Descargar SQL para Supabase** y pega ese archivo en el SQL Editor de Supabase.
   - **Desde terminal**: ejecuta `npm run db:export` (genera `supabase/exported-data.sql`).
4. En **Authentication → Users** de tu proyecto Supabase, crea el usuario/correo de los dueños para poder iniciar sesión en `/admin`.
5. Actualiza tu archivo `.env` en la raíz:
   ```env
   VITE_DATA_PROVIDER=supabase
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=TU_ANON_KEY
   ```
6. Reinicia `npm run dev` (o compila con `npm run build`).
