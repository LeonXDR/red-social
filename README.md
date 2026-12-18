# SOCIALIX

Red social con Next.js 15, TypeScript, Tailwind y Supabase (Auth, Postgres con RLS, Storage).

## Puesta en marcha
1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor** pega y ejecuta `supabase/schema.sql` (tablas, políticas RLS, buckets y triggers).
3. En **Authentication → URL Configuration** añade `http://localhost:3000` y tu dominio de Vercel como Site URL / Redirect URLs (necesario para recuperar contraseña).
4. Copia `.env.example` a `.env.local` y rellena la URL y la anon key (Project Settings → API).
5. `npm install && npm run dev` → http://localhost:3000

## Despliegue
Sube el repositorio a GitHub, impórtalo en Vercel y define las dos variables de entorno.

## Administrador
Convierte tu cuenta en admin desde el SQL Editor: `update profiles set is_admin = true where username = 'tu_usuario';`
(Un usuario normal no puede cambiar `is_admin` ni `status`: lo impide un trigger.)

## Incluido
Registro, login, logout, recuperar contraseña, perfil editable con foto, perfiles públicos/privados, seguir/dejar de seguir, publicar texto/foto/video con hashtags, me gusta, comentarios, compartir, editar y eliminar publicaciones propias, modo claro/oscuro, menú lateral (PC) e inferior (móvil), rutas protegidas, validación con Zod, límites de tamaño y formato.

## Pendiente (siguientes fases)
Reels, mensajes, notificaciones en tiempo real, explorar/búsqueda, historias, guardados, solicitudes de seguimiento para cuentas privadas y panel de administración.
